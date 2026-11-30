import { NextResponse } from 'next/server';
import { clearCart } from '@/server/cart';
import { errorResponse } from '@/server/errors';
import { ownerKey } from '@/server/session';

// DELETE /api/cart/clear
export async function DELETE() {
    try {
        return NextResponse.json({ message: 'Your bag is empty', cart: await clearCart(await ownerKey()) });
    } catch (err) {
        return errorResponse(err);
    }
}
