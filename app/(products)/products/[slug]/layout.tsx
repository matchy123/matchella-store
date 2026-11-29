import type { Metadata } from 'next';
import { findProductBySlug } from '@/lib/mock/products';
import { formatKES } from '@/lib/format';

// Title, description and share image for each product page
// TODO (backend phase): look the product up in the database instead of the sample catalogue
export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
    const product = findProductBySlug(params.slug);
    if (!product) return { title: 'Product not found' };
    const description = `${product.description} ${formatKES(product.price)}. Delivered across Kenya.`;
    // Share previews need a JPG/PNG photo; fall back to the brand image while products use SVG placeholders
    const photo = product.images.find((src) => !src.endsWith('.svg')) ?? '/opengraph-image.jpg';
    return {
        title: product.name,
        description,
        openGraph: { title: `${product.name} | Matchella`, description, images: [photo] },
        twitter: { card: 'summary_large_image', images: [photo] },
    };
}

export default function ProductLayout({ children }: { children: React.ReactNode }) {
    return children;
}
