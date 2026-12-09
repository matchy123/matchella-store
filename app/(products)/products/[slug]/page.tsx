import { notFound } from 'next/navigation';
import { findProductBySlug } from '@/server/catalog';
import ProductView from '@/components/product/ProductView';

// Loaded on the server so the name, description, price and photos are in the HTML (better for Google and slow phones)
export const dynamic = 'force-dynamic';

export default async function ProductPage({ params }: { params: { slug: string } }) {
    const product = await findProductBySlug(params.slug);
    if (!product) notFound();
    return <ProductView slug={params.slug} initialProduct={product} />;
}
