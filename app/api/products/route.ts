import { NextRequest, NextResponse } from 'next/server';
import { queryProducts } from '@/lib/mock/products';

// GET /api/products?page=&color=&size=&sortPrice=
export function GET(req: NextRequest) {
    const p = req.nextUrl.searchParams;
    return NextResponse.json(
        queryProducts({
            page: Number(p.get('page') ?? 1),
            color: p.get('color'),
            size: p.get('size'),
            sortPrice: p.get('sortPrice'),
        })
    );
}
