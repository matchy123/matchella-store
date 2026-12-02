import { NextResponse } from 'next/server';
import { findProductBySlug } from '@/server/catalog';
import { errorResponse } from '@/server/errors';

export const dynamic = 'force-dynamic';

// GET /api/products/:slug
export async function GET(_req: Request, { params }: { params: { slug: string } }) {
    try {
        const product = await findProductBySlug(params.slug);
        if (!product) return NextResponse.json({ message: 'Product not found' }, { status: 404 });
        return NextResponse.json({ product });
    } catch (err) {
        return errorResponse(err);
    }
}
