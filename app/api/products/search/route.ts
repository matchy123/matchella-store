import { NextRequest, NextResponse } from 'next/server';
import { queryProducts } from '@/server/catalog';
import { errorResponse } from '@/server/errors';

export const dynamic = 'force-dynamic';

// GET /api/products/search?query=&page=
export async function GET(req: NextRequest) {
    try {
        const p = req.nextUrl.searchParams;
        return NextResponse.json(await queryProducts({ search: p.get('query') ?? '', page: Number(p.get('page') ?? 1) }));
    } catch (err) {
        return errorResponse(err);
    }
}
