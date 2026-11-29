import type { MetadataRoute } from 'next';
import { siteConfig } from '@/lib/site';
import { products } from '@/lib/mock/products';

// TODO (backend phase): read products from the database instead of the sample catalogue
export default function sitemap(): MetadataRoute.Sitemap {
    const base = siteConfig.url;
    const pages = ['', '/products', '/products/collections/women', '/products/collections/women/pajama-sets',
        '/products/collections/women/shorts-sets', '/products/collections/kids', '/about', '/contact',
        '/delivery', '/exchanges', '/size-guide', '/faq', '/terms'];
    return [
        ...pages.map((p) => ({ url: `${base}${p}`, changeFrequency: 'weekly' as const, priority: p === '' ? 1 : 0.7 })),
        ...products.map((p) => ({ url: `${base}/products/${p.slug}`, changeFrequency: 'weekly' as const, priority: 0.8 })),
    ];
}
