import { NextRequest, NextResponse } from 'next/server';
import { cartJson, findProduct, getLines, setLines } from '@/lib/mock/cart';

// POST /api/cart/add  { productId, quantity, size, color }
export async function POST(req: NextRequest) {
    const { productId, quantity = 1, size, color } = await req.json();
    const product = findProduct(productId);
    if (!product) return NextResponse.json({ message: 'Product not found' }, { status: 404 });
    if (!size || !color) return NextResponse.json({ message: 'Please choose a size and colour' }, { status: 400 });

    const lines = [...getLines()];
    const existing = lines.find((l) => l.productId === productId && l.size === size && l.color === color);
    const wanted = (existing?.quantity ?? 0) + Number(quantity);
    if (wanted > product.quantity) {
        return NextResponse.json({ message: `Only ${product.quantity} left in stock` }, { status: 400 });
    }
    if (existing) existing.quantity = wanted;
    else lines.push({ productId, size, color, quantity: Number(quantity) });
    setLines(lines);
    return cartJson('Added to your bag');
}
