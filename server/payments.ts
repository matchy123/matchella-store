import 'server-only';
// Checkout payments with M-Pesa: send the prompt, follow the result, and settle the order.
import { Prisma } from '@prisma/client';
import { prisma } from './db';
import { StoreError } from './errors';
import { createHeldOrder, HOLD_MINUTES, releaseExpiredHolds, toOrderDTO, type ShippingInput } from './orders';
import { notifyOrderPaid } from './notifications';
import { friendlyResult, mpesaMode, parseCallback, stkPush, stkQuery } from './mpesa';
import { KENYAN_PHONE_REGEX, KENYAN_PHONE_MESSAGE, toMpesaPhone } from '@/lib/phone';
import { paymentsEnabled } from '@/lib/features';

// While online payments are switched off (lib/features.ts), customers order on WhatsApp instead.
function assertPaymentsOpen() {
    if (!paymentsEnabled) throw new StoreError('Online payment is not available yet. Please order on WhatsApp.', 503);
}

function payPhoneOrThrow(input: unknown) {
    const raw = String(input ?? '').replace(/\s+/g, '');
    if (!KENYAN_PHONE_REGEX.test(raw)) throw new StoreError(KENYAN_PHONE_MESSAGE.replace('phone number', 'M-Pesa number'));
    return toMpesaPhone(raw);
}

async function sendPrompt(order: { id: string; reference: string; total: number }, phone: string) {
    const payment = await prisma.payment.create({ data: { orderId: order.id, phone, amount: order.total } });
    try {
        const stk = await stkPush({ phone, amount: order.total, reference: order.reference });
        await prisma.payment.update({
            where: { id: payment.id },
            data: { merchantRequestId: stk.merchantRequestId, checkoutRequestId: stk.checkoutRequestId },
        });
    } catch (err) {
        await prisma.payment.update({ where: { id: payment.id }, data: { status: 'FAILED', resultDesc: (err as Error).message } });
        throw err;
    }
}

/** Checkout: create the order (items held for 5 minutes) and send the M-Pesa prompt. */
export async function startCheckout(
    ownerKey: string,
    shipping: Partial<ShippingInput> | undefined,
    payPhoneInput: unknown,
    customer?: { id: string; email: string } | null
) {
    assertPaymentsOpen();
    mpesaMode(); // fails early (in production) if payments aren't set up
    const phone = payPhoneOrThrow(payPhoneInput);
    const order = await createHeldOrder(ownerKey, shipping, customer);
    try {
        await sendPrompt(order, phone);
    } catch (err) {
        // the order stays on hold so the customer can try another number within the hold time
        return { reference: order.reference, promptSent: false, message: (err as Error).message, holdUntil: order.reservedUntil };
    }
    return { reference: order.reference, promptSent: true, message: 'Check your phone and enter your M-Pesa PIN.', holdUntil: order.reservedUntil };
}

/** Sends a new prompt for an unpaid order (e.g. after "wrong PIN" or with a different number). */
export async function retryPayment(ownerKey: string, reference: string, payPhoneInput: unknown) {
    assertPaymentsOpen();
    const phone = payPhoneOrThrow(payPhoneInput);
    await releaseExpiredHolds();
    const order = await prisma.order.findFirst({ where: { reference, ownerKey } });
    if (!order) throw new StoreError('Order not found', 404);
    if (order.status !== 'AWAITING_PAYMENT') throw new StoreError('This checkout has expired. Please check out again from your bag.', 410);
    const pending = await prisma.payment.findFirst({ where: { orderId: order.id, status: 'PENDING', createdAt: { gt: new Date(Date.now() - 60_000) } } });
    if (pending) throw new StoreError('A prompt was just sent. Please check your phone, or wait a minute before trying again.', 429);
    // give them a fresh hold window for the new attempt
    const updated = await prisma.order.update({ where: { id: order.id }, data: { reservedUntil: new Date(Date.now() + HOLD_MINUTES * 60_000) } });
    await sendPrompt(updated, phone);
    return { reference, promptSent: true, message: 'We sent a new prompt. Check your phone.', holdUntil: updated.reservedUntil };
}

// ── Settling a payment (from Safaricom's callback, or from asking Safaricom ourselves) ──

type Outcome = { resultCode: number; resultDesc: string; amount?: number; receipt?: string; raw?: unknown };

async function settle(paymentId: string, outcome: Outcome) {
    const payment = await prisma.payment.findUnique({ where: { id: paymentId }, include: { order: { include: { items: true } } } });
    if (!payment) return;

    // Safaricom may report the same payment twice: only fill in a missing receipt after the first time
    if (payment.status !== 'PENDING') {
        // (and keep the callback's details: amount, payer number, time)
        if (payment.status === 'PAID' && ((!payment.mpesaReceipt && outcome.receipt) || (!payment.rawCallback && outcome.raw))) {
            await prisma.payment.update({
                where: { id: payment.id },
                data: {
                    mpesaReceipt: payment.mpesaReceipt ?? outcome.receipt,
                    rawCallback: payment.rawCallback ? undefined : ((outcome.raw as any) ?? undefined),
                },
            });
        }
        return;
    }

    if (outcome.resultCode !== 0) {
        await prisma.payment.updateMany({
            where: { id: payment.id, status: 'PENDING' },
            data: { status: 'FAILED', resultCode: outcome.resultCode, resultDesc: outcome.resultDesc, rawCallback: (outcome.raw as any) ?? undefined },
        });
        return;
    }

    // Successful payment: check the amount before trusting it
    if (outcome.amount !== undefined && outcome.amount !== payment.amount) {
        await prisma.payment.update({
            where: { id: payment.id },
            data: { status: 'FAILED', resultCode: outcome.resultCode, resultDesc: `Amount mismatch: paid ${outcome.amount}, expected ${payment.amount}`, mpesaReceipt: outcome.receipt, rawCallback: (outcome.raw as any) ?? undefined },
        });
        if (payment.orderId) {
            await prisma.order.update({
                where: { id: payment.orderId },
                data: { adminNote: `Check payment ${outcome.receipt ?? ''}: KES ${outcome.amount} received but KES ${payment.amount} was due.` },
            });
        }
        return;
    }

    // An M-Pesa receipt can only ever pay for one thing
    if (outcome.receipt) {
        const used = await prisma.payment.findFirst({ where: { mpesaReceipt: outcome.receipt, id: { not: payment.id } }, select: { id: true } });
        if (used) {
            console.error('[payments] receipt already used', outcome.receipt);
            await prisma.payment.updateMany({
                where: { id: payment.id, status: 'PENDING' },
                data: { status: 'FAILED', resultCode: outcome.resultCode, resultDesc: `Receipt ${outcome.receipt} was already used for another payment` },
            });
            return;
        }
    }

    let claimed: { count: number };
    try {
        claimed = await prisma.payment.updateMany({
            where: { id: payment.id, status: 'PENDING' },
            data: { status: 'PAID', resultCode: 0, resultDesc: outcome.resultDesc, mpesaReceipt: outcome.receipt, rawCallback: (outcome.raw as any) ?? undefined },
        });
    } catch (err) {
        // the receipt is unique in the database: a second use is refused here too
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
            console.error('[payments] receipt already used (unique)', outcome.receipt);
            return;
        }
        throw err;
    }
    if (claimed.count === 0 || payment.isTest || !payment.order) return; // already handled, or an admin test

    const order = payment.order;
    await prisma.$transaction(async (tx) => {
        if (order.status === 'AWAITING_PAYMENT') {
            await tx.order.update({ where: { id: order.id }, data: { status: 'PAID', paymentStatus: 'PAID', reservedUntil: null } });
        } else if (order.status === 'CANCELLED') {
            // Paid after the hold ran out: take the stock again if it's still there
            let allBack = true;
            for (const item of order.items) {
                if (!item.variantId) continue;
                const got = await tx.productVariant.updateMany({ where: { id: item.variantId, stock: { gte: item.quantity } }, data: { stock: { decrement: item.quantity } } });
                if (got.count === 0) allBack = false;
            }
            await tx.order.update({
                where: { id: order.id },
                data: {
                    status: 'PAID',
                    paymentStatus: 'PAID',
                    adminNote: allBack ? 'Paid just after the hold expired; items were still available.' : 'PAID AFTER HOLD EXPIRED and some items were no longer in stock: contact the customer (refund or swap).',
                },
            });
        }
        // remove the paid items from the shopper's bag
        const cart = await tx.cart.findUnique({ where: { ownerKey: order.ownerKey }, include: { items: true } });
        if (cart) {
            for (const item of order.items) {
                const line = cart.items.find((c) => c.variantId === item.variantId);
                if (!line) continue;
                if (line.quantity <= item.quantity) await tx.cartItem.delete({ where: { id: line.id } });
                else await tx.cartItem.update({ where: { id: line.id }, data: { quantity: line.quantity - item.quantity } });
            }
        }
    });

    // only reached once per payment (the PENDING → PAID claim above), so emails go out once
    const paid = await prisma.order.findUnique({ where: { id: order.id }, include: { items: true, payments: true } });
    if (paid?.paymentStatus === 'PAID') await notifyOrderPaid(paid);
}

/** Handles what Safaricom posts to our secret callback URL. */
export async function handleCallback(body: unknown) {
    const cb = parseCallback(body);
    if (!cb) return;
    const payment = await prisma.payment.findUnique({ where: { checkoutRequestId: cb.checkoutRequestId } });
    if (!payment) {
        console.warn('[payments] callback for unknown checkout request', cb.checkoutRequestId);
        return;
    }
    if (cb.resultCode === 0 && payment.checkoutRequestId && !payment.checkoutRequestId.startsWith('ws_SIM_')) {
        // Never trust a "paid" callback on its own: ask Safaricom directly about this prompt
        let confirmed: Awaited<ReturnType<typeof stkQuery>> | null = null;
        try {
            confirmed = await stkQuery(payment.checkoutRequestId);
        } catch (err) {
            console.error('[payments] could not confirm callback with Safaricom', (err as Error).message);
        }
        if (!confirmed || confirmed.state === 'pending') {
            // keep the callback's details (receipt, amount, payer); the status check confirms and settles shortly
            await prisma.payment.updateMany({ where: { id: payment.id, status: 'PENDING' }, data: { rawCallback: body as any } });
            return;
        }
        if (confirmed.resultCode !== 0) {
            console.warn('[payments] callback said paid but Safaricom says', confirmed.resultCode, cb.checkoutRequestId);
            await settle(payment.id, { resultCode: confirmed.resultCode, resultDesc: confirmed.resultDesc, raw: body });
            return;
        }
    }
    await settle(payment.id, { resultCode: cb.resultCode, resultDesc: cb.resultDesc, amount: cb.amount, receipt: cb.receipt, raw: body });
}

// Don't ask Safaricom about the same prompt more than every few seconds
const lastQuery: Map<string, number> = ((globalThis as any).__matchellaLastQuery ??= new Map());

async function refreshPending(payment: { id: string; checkoutRequestId: string | null; createdAt: Date; status: string; rawCallback?: unknown }) {
    if (payment.status !== 'PENDING' || !payment.checkoutRequestId) return;
    const age = Date.now() - payment.createdAt.getTime();
    const simulated = payment.checkoutRequestId.startsWith('ws_SIM_');
    if (!simulated && age < 20_000) return; // give Safaricom's callback a chance first
    const last = lastQuery.get(payment.id) ?? 0;
    if (Date.now() - last < 5_000) return;
    lastQuery.set(payment.id, Date.now());
    try {
        const result = await stkQuery(payment.checkoutRequestId);
        if (result.state === 'done') {
            // a callback that arrived earlier (kept until confirmed) has the receipt, amount and payer
            const stored = payment.rawCallback ? parseCallback(payment.rawCallback) : null;
            const cb = stored && stored.checkoutRequestId === payment.checkoutRequestId && stored.resultCode === 0 && result.resultCode === 0 ? stored : null;
            await settle(payment.id, {
                resultCode: result.resultCode,
                resultDesc: result.resultDesc,
                receipt: cb?.receipt ?? result.receipt,
                amount: cb?.amount,
                raw: cb ? payment.rawCallback : undefined,
            });
        }
        else if (age > 3 * 60_000) await settle(payment.id, { resultCode: 1037, resultDesc: 'No response from the phone' });
    } catch (err) {
        console.error('[payments] status check failed', (err as Error).message);
    }
}

/** What the checkout page shows while waiting. */
export async function paymentStatus(ownerKey: string, reference: string) {
    await releaseExpiredHolds();
    let order = await prisma.order.findFirst({ where: { reference, ownerKey }, include: { payments: { orderBy: { createdAt: 'desc' } } } });
    if (!order) throw new StoreError('Order not found', 404);
    if (order.payments[0]) await refreshPending(order.payments[0]);
    order = await prisma.order.findFirstOrThrow({ where: { id: order.id }, include: { payments: { orderBy: { createdAt: 'desc' } } } });

    const latest = order.payments[0];
    if (order.paymentStatus === 'PAID') {
        const paid = order.payments.find((p) => p.status === 'PAID');
        return { state: 'paid' as const, reference, receipt: paid?.mpesaReceipt ?? null, message: friendlyResult(0, '') };
    }
    if (order.status === 'CANCELLED') return { state: 'expired' as const, reference, message: 'This checkout expired before payment. Your bag is still saved; please check out again.' };
    if (!latest || latest.status === 'FAILED') {
        return {
            state: 'failed' as const,
            reference,
            message: latest ? friendlyResult(latest.resultCode ?? -1, latest.resultDesc ?? '') : 'The payment did not start. Please try again.',
            holdUntil: order.reservedUntil,
        };
    }
    return { state: 'pending' as const, reference, message: 'Waiting for you to enter your M-Pesa PIN…', holdUntil: order.reservedUntil };
}

/** Order summary for the confirmation screen. */
export async function paidOrderSummary(ownerKey: string, reference: string) {
    const order = await prisma.order.findFirst({ where: { reference, ownerKey }, include: { items: true, payments: true } });
    return order ? toOrderDTO(order) : null;
}

// ── Admin: a small real payment to check the setup (and that AgentX records it) ──

export async function startTestPayment(phoneInput: unknown, amountInput: unknown) {
    const phone = payPhoneOrThrow(phoneInput);
    const amount = Math.round(Number(amountInput ?? 1));
    if (!Number.isInteger(amount) || amount < 1 || amount > 100) throw new StoreError('Test amount must be between KES 1 and KES 100');
    const payment = await prisma.payment.create({ data: { phone, amount, isTest: true } });
    try {
        const stk = await stkPush({ phone, amount, reference: 'TEST', description: 'Test' });
        await prisma.payment.update({ where: { id: payment.id }, data: { merchantRequestId: stk.merchantRequestId, checkoutRequestId: stk.checkoutRequestId } });
    } catch (err) {
        await prisma.payment.update({ where: { id: payment.id }, data: { status: 'FAILED', resultDesc: (err as Error).message } });
        throw err;
    }
    return { id: payment.id, mode: mpesaMode() };
}

// What Safaricom reported for a payment: from its callback when it arrived, otherwise from the status check
function testPaymentView(payment: {
    id: string; status: string; mpesaReceipt: string | null; resultCode: number | null; resultDesc: string | null;
    amount: number; phone: string; rawCallback: unknown; createdAt: Date;
}) {
    const cb = payment.rawCallback ? parseCallback(payment.rawCallback) : null;
    return {
        id: payment.id,
        status: payment.status as 'PENDING' | 'PAID' | 'FAILED',
        receipt: payment.mpesaReceipt,
        message: payment.status === 'PENDING' ? 'Waiting for the PIN…' : friendlyResult(payment.resultCode ?? -1, payment.resultDesc ?? ''),
        resultCode: payment.resultCode,
        resultDesc: payment.resultDesc,
        amount: payment.amount,
        phone: payment.phone,
        createdAt: payment.createdAt,
        // only in Safaricom's callback:
        callbackReceived: Boolean(cb),
        paidAmount: cb?.amount ?? null,
        payerPhone: cb?.phone ?? null,
        transactionDate: cb?.transactionDate ?? null, // YYYYMMDDHHmmss, Kenyan time
    };
}

export async function testPaymentStatus(id: string) {
    let payment = await prisma.payment.findUnique({ where: { id } });
    if (!payment || !payment.isTest) throw new StoreError('Test payment not found', 404);
    await refreshPending(payment);
    payment = await prisma.payment.findUniqueOrThrow({ where: { id } });
    return testPaymentView(payment);
}

/** The latest admin test payments, newest first. */
export async function recentTestPayments() {
    const rows = await prisma.payment.findMany({ where: { isTest: true }, orderBy: { createdAt: 'desc' }, take: 10 });
    return rows.map(testPaymentView);
}
