import { siteConfig } from './site';
import { formatKES } from './format';

type BagItem = { product: { name: string }; size: string; color: string; quantity: number; subtotal: number };

// WhatsApp link that opens a chat with Matchella, pre-filled with the shopper's bag.
// Used for checkout while M-Pesa payments are switched off (see lib/features.ts).
export function whatsappOrderLink(items: BagItem[], subtotal: number) {
    const lines = items.map((i) => `• ${i.quantity} × ${i.product.name} (${i.color}, size ${i.size}) = ${formatKES(i.subtotal)}`);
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
