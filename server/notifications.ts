import 'server-only';
// Emails sent when an order is paid: an alert to the shop and a confirmation to the customer.
// Sending never blocks or undoes a payment; failures are only logged.
import type { Order, OrderItem, Payment } from '@prisma/client';
import { siteConfig } from '@/lib/site';
import { formatKES } from '@/lib/format';
import { deliveryTimeFor } from '@/lib/delivery';
import { sendEmail } from './email';
import { StoreError } from './errors';

type PaidOrder = Order & { items: OrderItem[]; payments: Payment[] };

// customer-entered text goes into HTML, so escape it
const esc = (s: string | null | undefined) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

const receiptOf = (o: PaidOrder) => o.payments.find((p) => p.status === 'PAID')?.mpesaReceipt ?? '';

function layout(heading: string, body: string) {
    return `<!doctype html><html><body style="margin:0;background:#FFFBF0;font-family:Arial,Helvetica,sans-serif;color:#3E2723">
<div style="max-width:560px;margin:0 auto;padding:32px 24px">
  <p style="font-size:22px;font-family:Georgia,serif;margin:0 0 24px">Matchella</p>
  <h1 style="font-size:20px;margin:0 0 16px">${heading}</h1>
  ${body}
</div></body></html>`;
}

function itemsTable(o: PaidOrder) {
    const rows = o.items
        .map(
            (i) => `<tr>
  <td style="padding:8px 0;border-bottom:1px solid #eee3d0;font-size:14px"><strong>${esc(i.productName)}</strong><br>
    <span style="color:#77665D">${esc(i.colour)} · size ${esc(i.size)} · qty ${i.quantity}</span></td>
  <td style="padding:8px 0;border-bottom:1px solid #eee3d0;font-size:14px;text-align:right;white-space:nowrap">${formatKES(i.unitPrice * i.quantity)}</td>
</tr>`
        )
        .join('');
    return `<table style="width:100%;border-collapse:collapse;margin:0 0 12px">${rows}
<tr><td style="padding:10px 0;font-size:15px"><strong>Paid with M-Pesa</strong></td><td style="padding:10px 0;font-size:15px;text-align:right"><strong>${formatKES(o.total)}</strong></td></tr></table>`;
}

const itemsText = (o: PaidOrder) =>
    o.items.map((i) => `- ${i.productName} (${i.colour}, size ${i.size}) x${i.quantity}: ${formatKES(i.unitPrice * i.quantity)}`).join('\n');

const deliveryLine = (o: PaidOrder) =>
    o.deliveryFee === 0 ? 'Free Nairobi delivery' : 'Delivery cost to be confirmed with the customer';

/** Alert to the shop owner (ORDER_ALERT_EMAIL) for every paid order. */
async function alertShop(o: PaidOrder) {
    const to = process.env.ORDER_ALERT_EMAIL?.trim();
    if (!to) {
        console.warn(`[notify] ORDER_ALERT_EMAIL not set; no shop alert for ${o.reference}`);
        return;
    }
    const adminUrl = `${siteConfig.url}/admin/orders/${o.reference}`;
    const name = `${o.firstName} ${o.lastName}`;
    const html = layout(
        `New paid order ${esc(o.reference)}`,
        `${o.adminNote ? `<p style="background:#FFEDA2;border-radius:10px;padding:12px;font-size:14px;margin:0 0 16px"><strong>Note:</strong> ${esc(o.adminNote)}</p>` : ''}
  ${itemsTable(o)}
  <p style="font-size:14px;line-height:1.6;margin:0 0 16px">
    <strong>${esc(name)}</strong> · ${esc(o.phone)}${o.email ? ` · ${esc(o.email)}` : ''}<br>
    ${esc(o.address)}, ${esc(o.town)}, ${esc(o.county)}<br>
    ${deliveryLine(o)}<br>
    M-Pesa receipt: ${esc(receiptOf(o)) || 'n/a'}
  </p>
  <p style="margin:0"><a href="${adminUrl}" style="display:inline-block;background:#3E2723;color:#FFFBF0;text-decoration:none;border-radius:999px;padding:12px 22px;font-size:14px">Open order</a></p>`
    );
    const text = `New paid order ${o.reference}\n${o.adminNote ? `NOTE: ${o.adminNote}\n` : ''}\n${itemsText(o)}\nPaid: ${formatKES(o.total)}\n\n${name} · ${o.phone}${o.email ? ` · ${o.email}` : ''}\n${o.address}, ${o.town}, ${o.county}\n${deliveryLine(o)}\nM-Pesa receipt: ${receiptOf(o) || 'n/a'}\n\n${adminUrl}`;
    await sendEmail({ to, subject: `New order ${o.reference}: ${formatKES(o.total)} from ${o.firstName} (${o.county})`, html, text });
}

/** Confirmation to the customer, if we have their email. */
async function confirmToCustomer(o: PaidOrder) {
    if (!o.email) return;
    const wa = `https://wa.me/${siteConfig.whatsappNumber}`;
    const delivery =
        o.deliveryFee === 0
            ? `Your Nairobi delivery is free. Expect it in about ${deliveryTimeFor(o.county)}.`
            : `We'll call or WhatsApp you on ${esc(o.phone)} to confirm the delivery cost and timing (usually ${deliveryTimeFor(o.county)}). Delivery is paid separately to our M-Pesa till.`;
    const html = layout(
        `Thank you, ${esc(o.firstName)}! Your order is confirmed.`,
        `<p style="font-size:15px;line-height:1.5;margin:0 0 16px">Order <strong>${esc(o.reference)}</strong>${receiptOf(o) ? ` · M-Pesa receipt <strong>${esc(receiptOf(o))}</strong>` : ''}</p>
  ${itemsTable(o)}
  <p style="font-size:14px;line-height:1.6;margin:0 0 16px"><strong>Delivering to</strong><br>${esc(o.address)}, ${esc(o.town)}, ${esc(o.county)}</p>
  <p style="font-size:14px;line-height:1.6;margin:0 0 16px">${delivery}</p>
  <p style="font-size:13px;line-height:1.5;color:#77665D;margin:0">Questions? Reply on <a href="${wa}" style="color:#3E2723">WhatsApp</a> with your order number.</p>`
    );
    const text = `Thank you, ${o.firstName}! Your order ${o.reference} is confirmed.${receiptOf(o) ? ` M-Pesa receipt ${receiptOf(o)}.` : ''}\n\n${itemsText(o)}\nPaid: ${formatKES(o.total)}\n\nDelivering to: ${o.address}, ${o.town}, ${o.county}\n${delivery.replace(/<[^>]+>/g, '')}\n\nQuestions? WhatsApp us: ${wa}`;
    await sendEmail({ to: o.email, subject: `Your Matchella order ${o.reference} is confirmed`, html, text });
}

/** Sends both emails; never throws. */
export async function notifyOrderPaid(order: PaidOrder) {
    const results = await Promise.allSettled([alertShop(order), confirmToCustomer(order)]);
    for (const r of results) {
        if (r.status === 'rejected') console.error(`[notify] email for ${order.reference} failed:`, (r.reason as Error)?.message);
    }
}

/** Admin "Send test alert": a sample shop alert through the same path as real orders. Returns where it went (partly hidden). */
export async function sendTestShopAlert() {
    const to = process.env.ORDER_ALERT_EMAIL?.trim();
    if (!to) throw new StoreError('ORDER_ALERT_EMAIL is not set in Vercel yet, so there is nowhere to send alerts.', 400);
    const now = new Date();
    const sample = {
        id: 'test', reference: 'TEST-ALERT', ownerKey: 'test', customerId: null, email: null,
        status: 'PAID', paymentStatus: 'PAID',
        firstName: 'Test', lastName: 'Customer', phone: '0712 345 678',
        address: 'Sample Apartments, House 4', town: 'Kilimani', county: 'Nairobi',
        subtotal: 2800, deliveryFee: null, deliveryPaid: false, total: 2800, reservedUntil: null,
        adminNote: 'TEST ALERT: this is not a real order. If you can see this on your phone, order alerts are working.',
        createdAt: now, updatedAt: now,
        items: [{ productName: 'Cream Peach Muslin Pajama Set', colour: 'white', size: 'XL', quantity: 1, unitPrice: 2800 }],
        payments: [{ status: 'PAID', mpesaReceipt: 'TEST000000' }],
    } as unknown as PaidOrder;
    await alertShop(sample);
    const [user, domain] = to.split('@');
    return { sentTo: `${user.slice(0, 3)}***@${domain}` };
}
