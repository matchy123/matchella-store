import { NextResponse } from 'next/server';
import { findProductBySlug } from '@/lib/mock/products';

// GET /api/products/:slug
export function GET(_req: Request, { params }: { params: { slug: string } }) {
    const product = findProductBySlug(params.slug);
    if (!product) {
        return NextResponse.json({ message: 'Product not found' }, { status: 404 });
    }
    return NextResponse.json({ product });
}
