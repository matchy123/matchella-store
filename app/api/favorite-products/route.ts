import { NextResponse } from 'next/server';
import { listWishlist } from '@/server/wishlist';
import { errorResponse } from '@/server/errors';
import { ownerKey } from '@/server/session';

export const dynamic = 'force-dynamic';

// GET /api/favorite-products  → { favoriteProducts: { savedItems: Product[] } }
export async function GET() {
    try {
        return NextResponse.json({ favoriteProducts: { savedItems: await listWishlist(await ownerKey()) } });
    } catch (err) {
        return errorResponse(err);
    }
}
