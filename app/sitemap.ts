import type { MetadataRoute } from 'next';
import { siteConfig } from '@/lib/site';
import { listActiveProductSlugs } from '@/server/catalog';

// Built on request so new products appear straight away
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const base = siteConfig.url;
    const pages = ['', '/products', '/products/collections/women', '/products/collections/kids', '/products/collections/accessories',
        '/products/collections/accessories/bonnets', '/products/collections/accessories/scrunchies', '/about', '/contact',
        '/delivery', '/exchanges', '/size-guide', '/faq', '/terms', '/privacy'];
    const products = await listActiveProductSlugs();
    return [
        ...pages.map((p) => ({ url: `${base}${p}`, changeFrequency: 'weekly' as const, priority: p === '' ? 1 : 0.7 })),
        ...products.map((p) => ({ url: `${base}/products/${p.slug}`, lastModified: p.updatedAt, changeFrequency: 'weekly' as const, priority: 0.8 })),
    ];
}
