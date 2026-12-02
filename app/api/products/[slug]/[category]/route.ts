import { NextRequest, NextResponse } from 'next/server';
import { queryProducts } from '@/server/catalog';
import { errorResponse } from '@/server/errors';

export const dynamic = 'force-dynamic';

// GET /api/products/:audience/:category   (category "all" = every category for that audience)
// The first segment is named [slug] because Next.js allows one name per dynamic level; here it is the audience.
export async function GET(req: NextRequest, { params }: { params: { slug: string; category: string } }) {
    try {
        const p = req.nextUrl.searchParams;
        return NextResponse.json(
            await queryProducts({
                audience: params.slug,
                category: params.category,
                page: Number(p.get('page') ?? 1),
                colors: p.get('color'),
                sizes: p.get('size'),
                sortPrice: p.get('sortPrice'),
            })
        );
    } catch (err) {
        return errorResponse(err);
    }
}
