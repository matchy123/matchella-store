import { NextRequest, NextResponse } from 'next/server';
import { addToCart } from '@/server/cart';
import { errorResponse } from '@/server/errors';
import { ownerKey } from '@/server/session';

// POST /api/cart/add  { productId, quantity, size, color }
export async function POST(req: NextRequest) {
    try {
        const { productId, quantity = 1, size, color } = await req.json();
        const cart = await addToCart(await ownerKey(), String(productId), String(color ?? ''), String(size ?? ''), Number(quantity));
        return NextResponse.json({ message: 'Added to your bag', cart });
    } catch (err) {
        return errorResponse(err);
    }
}
