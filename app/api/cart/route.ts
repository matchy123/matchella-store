import { NextResponse } from 'next/server';
import { getCart } from '@/server/cart';
import { errorResponse } from '@/server/errors';
import { ownerKey } from '@/server/session';

export const dynamic = 'force-dynamic';

// GET /api/cart
export async function GET() {
    try {
        return NextResponse.json({ cart: await getCart(await ownerKey()) });
    } catch (err) {
        return errorResponse(err);
    }
}
