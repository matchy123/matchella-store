import { sizeLabel } from '@/lib/sizes';
import { siteConfig } from './site';
import { formatKES } from './format';

type BagItem = { product: { name: string }; size: string; color: string; quantity: number; subtotal: number };

// WhatsApp link that opens a chat with Matchella, pre-filled with the shopper's bag.
// Used for checkout while M-Pesa payments are switched off (see lib/features.ts).
export function whatsappOrderLink(items: BagItem[], subtotal: number) {
    const lines = items.map((i) => `• ${i.quantity} × ${i.product.name} (${i.color}, ${sizeLabel(i.size).toLowerCase()}) = ${formatKES(i.subtotal)}`);
    const text = [
        "Hi Matchella! I'd like to order:",
        '',
        ...lines,
        '',
        `Subtotal: ${formatKES(subtotal)}`,
        '',
        'My name:',
        'Delivery location (county, town/area):',
    ].join('\n');
    return `https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(text)}`;
}

type PaidOrderInfo = {
    reference: string;
    receipt?: string | null;
    total: number;
    items: BagItem[];
    name: string;
    phone: string;
    town: string;
    county: string;
    address: string;
};

// After payment: the customer sends this to Matchella to arrange delivery.
// The "Check" link opens the order on the admin page (admin login needed), where the payment is
// confirmed from the database, so a copied or edited message can't pass as a real payment.
export function whatsappPaidOrderLink(o: PaidOrderInfo) {
    const lines = o.items.map((i) => `• ${i.quantity} × ${i.product.name} (${i.color}, ${sizeLabel(i.size).toLowerCase()}) = ${formatKES(i.subtotal)}`);
    const text = [
        `Hi Matchella! I've paid for order ${o.reference}.`,
        '',
        ...lines,
        '',
        `Paid: ${formatKES(o.total)} with M-Pesa${o.receipt ? ` (receipt ${o.receipt})` : ''}`,
        '',
        `Deliver to: ${o.name}, ${o.phone}`,
        `${o.address}, ${o.town}, ${o.county}`,
        '',
        `Check: ${siteConfig.url}/admin/orders/${o.reference}`,
    ].join('\n');
    return `https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(text)}`;
}

// A general question from a page (e.g. checkout), with what's in the bag for context
export function whatsappQuestionLink(items: BagItem[]) {
    const text = items.length
        ? `Hi Matchella! I have a question about: ${items.map((i) => `${i.product.name} (${i.color}, ${sizeLabel(i.size).toLowerCase()})`).join(', ')}`
        : 'Hi Matchella! I have a question.';
    return `https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(text)}`;
}
