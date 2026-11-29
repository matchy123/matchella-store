import { NextRequest, NextResponse } from 'next/server';
import { cartJson, findProduct, getLines, setLines } from '@/lib/mock/cart';

type Ctx = { params: { productId: string } };

// DELETE /api/cart/item/:productId?size=&color=
export function DELETE(req: NextRequest, { params }: Ctx) {
    const size = req.nextUrl.searchParams.get('size');
    const color = req.nextUrl.searchParams.get('color');
    setLines(getLines().filter((l) => !(l.productId === params.productId && l.size === size && l.color === color)));
    return cartJson('Removed from your bag');
}

// PUT /api/cart/item/:productId?size=&color=&quantity=
export function PUT(req: NextRequest, { params }: Ctx) {
    const p = req.nextUrl.searchParams;
    const quantity = Number(p.get('quantity'));
    const product = findProduct(params.productId);
    if (!product || quantity < 1) return NextResponse.json({ message: 'Invalid quantity' }, { status: 400 });
    if (quantity > product.quantity) return NextResponse.json({ message: `Only ${product.quantity} left in stock` }, { status: 400 });
    const lines = getLines().map((l) =>
        l.productId === params.productId && l.size === p.get('size') && l.color === p.get('color') ? { ...l, quantity } : l
    );
    setLines(lines);
    return cartJson();
}
