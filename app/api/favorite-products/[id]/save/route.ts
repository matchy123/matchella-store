import { NextResponse } from 'next/server';
import { toggleWishlist } from '@/server/wishlist';
import { errorResponse } from '@/server/errors';
import { ownerKey } from '@/server/session';

// POST /api/favorite-products/:id/save  → toggles the product in the wishlist
export async function POST(_req: Request, { params }: { params: { id: string } }) {
    try {
        return NextResponse.json(await toggleWishlist(await ownerKey(), params.id));
    } catch (err) {
        return errorResponse(err);
    }
}
