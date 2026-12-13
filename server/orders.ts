import 'server-only';
// Orders: created from the bag at checkout (items held while the customer pays), read on the account pages.
import { priceFor } from '@/lib/price';
import { Prisma } from '@prisma/client';
import type { Order as OrderRow, OrderItem, OrderStatus, Payment, PaymentStatus } from '@prisma/client';
import { prisma } from '@/server/db';
import { deliveryFeeFor } from '@/lib/delivery';
import { KENYAN_COUNTIES } from '@/constants/states';
import { StoreError } from './errors';
import { isAdmin } from './admin-auth';

export const HOLD_MINUTES = 5;

const STATUS_LABEL: Record<OrderStatus, string> = {
    AWAITING_PAYMENT: 'Awaiting payment',
    PAID: 'Processing',
    SHIPPED: 'Shipped',
    DELIVERED: 'Delivered',
    CANCELLED: 'Cancelled',
};
const PAYMENT_LABEL: Record<PaymentStatus, string> = { PENDING: 'Pending', PAID: 'Paid', FAILED: 'Failed' };

// Shape the account pages use
export function toOrderDTO(o: OrderRow & { items: OrderItem[]; payments?: Payment[] }) {
    const paid = o.payments?.find((p) => p.status === 'PAID');
    return {
        _id: o.reference,
        paymentReference: o.reference,
        user: o.customerId ?? 'guest',
        items: o.items.map((i) => ({
            product: { name: i.productName, slug: i.productSlug, images: i.imageUrl ? [i.imageUrl] : [] },
            quantity: i.quantity,
            color: i.colour,
            size: i.size,
            subtotal: i.unitPrice * i.quantity,
        })),
        shippingAddress: {
            firstName: o.firstName,
            lastName: o.lastName,
            phoneNumber: o.phone,
            address: o.address,
            city: o.town,
            state: o.county,
            country: 'Kenya',
        },
        subtotal: o.subtotal,
        deliveryFee: o.deliveryFee, // null = to be confirmed
        deliveryPaid: o.deliveryPaid,
        totalAmount: o.total,
        paymentStatus: PAYMENT_LABEL[o.paymentStatus],
        orderStatus: STATUS_LABEL[o.status],
        paymentId: { paymentMethod: 'M-Pesa', receipt: paid?.mpesaReceipt ?? null },
        createdAt: o.createdAt.toISOString(),
        updatedAt: o.updatedAt.toISOString(),
    } as unknown as Order;
}

export type ShippingInput = {
    firstName: string;
    lastName: string;
    phoneNumber: string;
    address: string;
    city: string;
    state: string; // county
    email?: string; // optional, for the order confirmation
};

export function validateShipping(s: Partial<ShippingInput> | undefined): ShippingInput {
    const fields: (keyof ShippingInput)[] = ['firstName', 'lastName', 'phoneNumber', 'address', 'city', 'state'];
    for (const f of fields) {
        if (!s?.[f] || typeof s[f] !== 'string' || !s[f]!.trim()) throw new StoreError('Please complete your delivery details');
    }
    if (!KENYAN_COUNTIES.includes(s!.state!)) throw new StoreError('Please choose a valid county');
    return s as ShippingInput;
}

// A guest's optional email for the confirmation (ignored if it doesn't look like an email)
function guestEmail(input: unknown) {
    const email = String(input ?? '').trim().toLowerCase();
    return email.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : undefined;
}

const newReference = () => `MC-${Math.floor(100000 + Math.random() * 900000)}`;

/** Puts held items back into stock and cancels the order (only if it is still awaiting payment). */
export async function releaseHold(orderId: string, note?: string) {
    await prisma.$transaction(async (tx) => {
        const claimed = await tx.order.updateMany({
            where: { id: orderId, status: 'AWAITING_PAYMENT' },
            data: { status: 'CANCELLED', reservedUntil: null, ...(note ? { adminNote: note } : {}) },
        });
        if (claimed.count === 0) return; // already paid or released
        const items = await tx.orderItem.findMany({ where: { orderId } });
        for (const item of items) {
            if (item.variantId) await tx.productVariant.updateMany({ where: { id: item.variantId }, data: { stock: { increment: item.quantity } } });
        }
    });
}

/** Releases holds that ran out without payment. Cheap to call often (usually finds nothing). */
export async function releaseExpiredHolds() {
    const expired = await prisma.order.findMany({
        where: { status: 'AWAITING_PAYMENT', reservedUntil: { lt: new Date() } },
        select: { id: true },
        take: 50,
    });
    for (const o of expired) await releaseHold(o.id, 'Not paid within the hold time; items released.');
}

/**
 * Turns the bag into an order that is AWAITING_PAYMENT and holds its items for HOLD_MINUTES.
 * The bag is kept until payment succeeds. Any earlier unpaid order from the same shopper is released first.
 */
export async function createHeldOrder(ownerKey: string, shippingInput: Partial<ShippingInput> | undefined, customer?: { id: string; email: string } | null) {
    const shipping = validateShipping(shippingInput);
    const admin = isAdmin(); // a signed-in admin may buy hidden products (the KES 1 test product)
    await releaseExpiredHolds();

    // only one unpaid order per shopper at a time
    const previous = await prisma.order.findMany({ where: { ownerKey, status: 'AWAITING_PAYMENT' }, select: { id: true } });
    for (const p of previous) await releaseHold(p.id, 'Replaced by a newer checkout.');

    for (let attempt = 0; attempt < 5; attempt++) {
        try {
            return await prisma.$transaction(async (tx) => {
                const cart = await tx.cart.findUnique({
                    where: { ownerKey },
                    include: {
                        items: {
                            include: { variant: { include: { product: true, colour: { include: { images: { orderBy: { position: 'asc' }, take: 1 } } } } } },
                        },
                    },
                });
                if (!cart || cart.items.length === 0) throw new StoreError('Your bag is empty');

                // Hold the stock only if enough is left (protects against two people buying the last one)
                for (const item of cart.items) {
                    if (!item.variant.product.active && !admin) throw new StoreError(`${item.variant.product.name} is no longer available. Please update your bag.`, 409);
                    const updated = await tx.productVariant.updateMany({
                        where: { id: item.variantId, stock: { gte: item.quantity } },
                        data: { stock: { decrement: item.quantity } },
                    });
                    if (updated.count === 0) {
                        throw new StoreError(
                            `Sorry, ${item.variant.product.name} (${item.variant.colour.name}, size ${item.variant.size}) just sold out. Please update your bag.`,
                            409
                        );
                    }
                }

                const subtotal = cart.items.reduce((sum, i) => sum + priceFor(i.variant.product, i.variant.size) * i.quantity, 0);
                return tx.order.create({
                    data: {
                        reference: newReference(),
                        ownerKey,
                        customerId: customer?.id,
                        email: customer?.email ?? guestEmail(shippingInput?.email),
                        status: 'AWAITING_PAYMENT',
                        paymentStatus: 'PENDING',
                        firstName: shipping.firstName.trim(),
                        lastName: shipping.lastName.trim(),
                        phone: shipping.phoneNumber.replace(/\s+/g, ''),
                        address: shipping.address.trim(),
                        town: shipping.city.trim(),
                        county: shipping.state,
                        subtotal,
                        deliveryFee: deliveryFeeFor(shipping.state, subtotal), // 0 = free, null = to be confirmed
                        total: subtotal, // delivery is paid separately
                        reservedUntil: new Date(Date.now() + HOLD_MINUTES * 60_000),
                        items: {
                            create: cart.items.map((i) => ({
                                variantId: i.variantId,
                                productName: i.variant.product.name,
                                productSlug: i.variant.product.slug,
                                colour: i.variant.colour.name,
                                size: i.variant.size,
                                unitPrice: priceFor(i.variant.product, i.variant.size),
                                quantity: i.quantity,
                                imageUrl: i.variant.colour.images[0]?.url,
                            })),
                        },
                    },
                });
            });
        } catch (err) {
            // retry only if the random order number happened to be taken already
            if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') continue;
            throw err;
        }
    }
    throw new StoreError('Could not create your order. Please try again.', 500);
}

// Orders belonging to a signed-in customer (unpaid, released checkouts are not shown)
export async function listOrders(customerId: string) {
    const rows = await prisma.order.findMany({
        where: { customerId, NOT: { status: 'CANCELLED', paymentStatus: { not: 'PAID' } } },
        orderBy: { createdAt: 'desc' },
        include: { items: true, payments: true },
    });
    return rows.map(toOrderDTO);
}

export async function getOrder(customerId: string, reference: string) {
    const row = await prisma.order.findFirst({ where: { customerId, reference }, include: { items: true, payments: true } });
    return row ? toOrderDTO(row) : null;
}
