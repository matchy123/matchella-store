import { NextRequest, NextResponse } from 'next/server';
import { queryProducts } from '@/lib/mock/products';

// GET /api/products/search?query=&page=
export function GET(req: NextRequest) {
    const p = req.nextUrl.searchParams;
    return NextResponse.json(
        queryProducts({ search: p.get('query') ?? '', page: Number(p.get('page') ?? 1) })
    );
}
