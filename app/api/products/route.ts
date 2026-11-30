import { NextRequest, NextResponse } from 'next/server';
import { queryProducts } from '@/server/catalog';
import { errorResponse } from '@/server/errors';

export const dynamic = 'force-dynamic';

// GET /api/products?page=&color=&size=&sortPrice=
export async function GET(req: NextRequest) {
    try {
        const p = req.nextUrl.searchParams;
        return NextResponse.json(
            await queryProducts({ page: Number(p.get('page') ?? 1), colors: p.get('color'), sizes: p.get('size'), sortPrice: p.get('sortPrice') })
        );
    } catch (err) {
        return errorResponse(err);
    }
}
