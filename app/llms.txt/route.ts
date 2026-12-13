import { prisma } from '@/server/db';
import { priceLabel } from '@/lib/price';
import { siteConfig } from '@/lib/site';
import { formatKES } from '@/lib/format';

// llms.txt: a plain summary of the shop for AI assistants (ChatGPT, Claude, Perplexity, Gemini) to read and cite
export const dynamic = 'force-dynamic';

export async function GET() {
    const url = siteConfig.url;
    const products = await prisma.product.findMany({
        where: { active: true },
        orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
        select: { name: true, slug: true, price: true, sizePrices: true, description: true, category: { select: { audience: true } } },
    });
    const line = (p: (typeof products)[number]) => `- [${p.name}](${url}/products/${p.slug}): ${priceLabel(p)}. ${p.description.replace(/\s+/g, ' ').trim()}`;
    const group = (audience: string) => products.filter((p) => p.category.audience === audience).map(line).join('\n') || '- Coming soon';
    const body = `# Matchella

> Matchella is a Kenyan online shop for soft, high-quality cotton pajamas for women and kids, plus bonnets and scrunchies. Breathable pajama sets, delivered in Nairobi and across Kenya, paid with M-Pesa.

- Website: ${url}
- Based in: Nairobi, Kenya. Delivers countrywide.
- Delivery: Nairobi ${siteConfig.delivery.nairobiDays}, rest of Kenya ${siteConfig.delivery.countrywideDays}. Free Nairobi delivery on orders over ${formatKES(siteConfig.freeDeliveryThreshold)}.
- Payment: M-Pesa.
- Exchanges: within ${siteConfig.exchangeDays} days.
- Order or ask on WhatsApp: https://wa.me/${siteConfig.whatsappNumber}
- TikTok (main channel): ${siteConfig.social.tiktok}
- Instagram: ${siteConfig.social.instagram}

## Women's pajamas
${group('WOMEN')}

## Kids' pajamas
${group('KIDS')}

## Accessories (bonnets and scrunchies)
${group('ACCESSORIES')}

## Help
- [Shop all pajamas](${url}/products)
- [Size guide](${url}/size-guide)
- [Delivery and fees](${url}/delivery)
- [Exchanges](${url}/exchanges)
- [FAQ](${url}/faq)
- [About Matchella](${url}/about)
- [Contact](${url}/contact)
`;
    return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}
