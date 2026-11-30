import type { Metadata } from 'next';
import { findProductBySlug } from '@/server/catalog';
import { formatKES } from '@/lib/format';

// Title, description and share image for each product page
export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
    const product = await findProductBySlug(params.slug);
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
