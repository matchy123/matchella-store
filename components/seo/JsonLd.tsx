import { siteConfig } from '@/lib/site';
import { priceRange } from '@/lib/price';
import { isRealLink } from '@/lib/features';

// Structured data (schema.org) that search engines and AI assistants read to understand the shop
export default function JsonLd({ data }: { data: object }) {
    return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}

export const absoluteUrl = (src: string) => (/^https?:\/\//.test(src) ? src : `${siteConfig.url}${src.startsWith('/') ? '' : '/'}${src}`);

/** Who Matchella is: an online clothing store in Kenya selling cotton pajamas */
export function storeJsonLd() {
    const url = siteConfig.url;
    const sameAs = Object.values(siteConfig.social).filter(isRealLink);
    return {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': ['OnlineStore', 'ClothingStore'],
                '@id': `${url}/#store`,
                name: siteConfig.name,
                url,
                logo: absoluteUrl('/icon.png'),
                image: absoluteUrl('/opengraph-image.jpg'),
                description: siteConfig.description,
                slogan: siteConfig.tagline,
                telephone: `+${siteConfig.whatsappNumber}`,
                currenciesAccepted: siteConfig.currency,
                paymentAccepted: 'M-Pesa',
                priceRange: 'KES',
                areaServed: { '@type': 'Country', name: siteConfig.country },
                address: { '@type': 'PostalAddress', addressLocality: 'Nairobi', addressCountry: 'KE' },
                knowsAbout: ['cotton pajamas', 'women pajamas', 'kids pajamas', 'pajama sets', 'sleepwear'],
                contactPoint: { '@type': 'ContactPoint', telephone: `+${siteConfig.whatsappNumber}`, contactType: 'customer service', areaServed: 'KE', availableLanguage: ['English', 'Swahili'] },
                ...(sameAs.length ? { sameAs } : {}),
            },
            {
                '@type': 'WebSite',
                '@id': `${url}/#website`,
                name: siteConfig.name,
                url,
                publisher: { '@id': `${url}/#store` },
                inLanguage: 'en-KE',
            },
        ],
    };
}

/** A product with its price and stock, so search results can show "KES 2,500 · In stock" */
export function productJsonLd(p: Product) {
    const url = `${siteConfig.url}/products/${p.slug}`;
    const images = p.images.filter((src) => !src.endsWith('.svg')).map(absoluteUrl);
    const range = priceRange(p);
    return {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: p.name,
        description: p.description,
        url,
        sku: p.slug,
        brand: { '@type': 'Brand', name: siteConfig.name },
        category: p.gender?.gender === 'accessories' ? (p.category === 'bonnets' ? 'Bonnets' : 'Scrunchies') : p.gender?.gender === 'kids' ? 'Kids pajamas' : 'Women pajamas',
        ...(p.gender?.gender === 'accessories' ? {} : { material: 'Cotton' }),
        color: p.colors.join(', '),
        size: p.sizes.join(', '),
        ...(images.length ? { image: images } : {}),
        offers: {
            // sizes that cost differently (bonnets) are shown as a price range
            ...(range.min === range.max ? { '@type': 'Offer', price: p.price } : { '@type': 'AggregateOffer', lowPrice: range.min, highPrice: range.max, offerCount: p.sizes.length }),
            url,
            priceCurrency: siteConfig.currency,
            availability: p.quantity > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
            itemCondition: 'https://schema.org/NewCondition',
            seller: { '@id': `${siteConfig.url}/#store` },
            shippingDetails: {
                '@type': 'OfferShippingDetails',
                shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'KE' },
            },
            hasMerchantReturnPolicy: {
                '@type': 'MerchantReturnPolicy',
                applicableCountry: 'KE',
                returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
                merchantReturnDays: siteConfig.exchangeDays,
            },
        },
    };
}
