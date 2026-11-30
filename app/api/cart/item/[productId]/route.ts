import { NextRequest, NextResponse } from 'next/server';
import { removeFromCart, updateCartQuantity } from '@/server/cart';
import { errorResponse } from '@/server/errors';
import { ownerKey } from '@/server/session';

type Ctx = { params: { productId: string } };

// DELETE /api/cart/item/:productId?size=&color=
export async function DELETE(req: NextRequest, { params }: Ctx) {
    try {
        const p = req.nextUrl.searchParams;
        const cart = await removeFromCart(await ownerKey(), params.productId, p.get('color') ?? '', p.get('size') ?? '');
        return NextResponse.json({ message: 'Removed from your bag', cart });
    } catch (err) {
        return errorResponse(err);
    }
}

// PUT /api/cart/item/:productId?size=&color=&quantity=
export async function PUT(req: NextRequest, { params }: Ctx) {
    try {
        const p = req.nextUrl.searchParams;
        const cart = await updateCartQuantity(await ownerKey(), params.productId, p.get('color') ?? '', p.get('size') ?? '', Number(p.get('quantity')));
        return NextResponse.json({ cart });
    } catch (err) {
        return errorResponse(err);
    }
}
