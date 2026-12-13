import type { Metadata } from 'next';
import { findProductBySlug } from '@/server/catalog';
import { formatKES } from '@/lib/format';
import JsonLd, { productJsonLd } from '@/components/seo/JsonLd';

// Title, description and share image for each product page
export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
    const product = await findProductBySlug(params.slug);
    if (!product) return { title: 'Product not found' };
    const description = `${product.description} ${formatKES(product.price)}. Delivered across Kenya.`;
    // Share previews need a JPG/PNG photo; fall back to the brand image while products use SVG placeholders
    const photo = product.images.find((src) => !src.endsWith('.svg')) ?? '/opengraph-image.jpg';
    const gender = product.gender?.gender;
    const kind = gender === 'accessories' ? 'Accessories' : `${gender === 'kids' ? 'Kids' : 'Women'}'s Cotton Pajamas`;
    return {
        title: `${product.name} | ${kind} Kenya`,
        description,
        alternates: { canonical: `/products/${product.slug}` },
        openGraph: { title: `${product.name} | Matchella`, description, images: [photo] },
        twitter: { card: 'summary_large_image', images: [photo] },
    };
}

// the page itself loads in the browser; this server part puts the product's name, price and stock in the HTML for search engines
export default async function ProductLayout({ children, params }: { children: React.ReactNode; params: { slug: string } }) {
    const product = await findProductBySlug(params.slug);
    return (
        <>
            {product && <JsonLd data={productJsonLd(product)} />}
            {children}
        </>
    );
}
