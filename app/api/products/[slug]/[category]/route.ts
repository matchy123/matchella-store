import { NextRequest, NextResponse } from 'next/server';
import { queryProducts } from '@/lib/mock/products';

// GET /api/products/:gender/:category   (category "all" = every category for that gender)
// The first segment is named [slug] because Next.js requires one name per dynamic level;
// here it holds the gender (women | men | kids).
export function GET(req: NextRequest, { params }: { params: { slug: string; category: string } }) {
    const p = req.nextUrl.searchParams;
    return NextResponse.json(
        queryProducts({
            gender: params.slug,
            category: params.category,
            page: Number(p.get('page') ?? 1),
            color: p.get('color'),
            size: p.get('size'),
            sortPrice: p.get('sortPrice'),
        })
    );
}
