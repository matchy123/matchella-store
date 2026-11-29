import { NextRequest, NextResponse } from 'next/server';
import { currentUser, orders, visitorId } from '@/lib/mock/session';
import { findProduct, getLines, setLines } from '@/lib/mock/cart';
import { deliveryFeeFor } from '@/lib/delivery';

export const dynamic = 'force-dynamic';

// GET /api/orders  → orders placed from this browser (sign-in required)
export function GET() {
    if (!currentUser()) return NextResponse.json({ message: 'Please sign in to see your orders' }, { status: 401 });
    const list = [...(orders.get(visitorId()) ?? [])].reverse();
    return NextResponse.json({ orders: list });
}

// POST /api/orders  { shippingAddress }  → turns the bag into a paid order (DEMO checkout)
// TODO (backend phase): only create the order as Paid after the M-Pesa callback confirms payment.
export async function POST(req: NextRequest) {
    const { shippingAddress } = await req.json();
    const items = getLines()
        .map((l) => {
            const product = findProduct(l.productId);
            return product ? { product, quantity: l.quantity, color: l.color, size: l.size, subtotal: product.price * l.quantity } : null;
        })
        .filter(Boolean) as any[];
    if (items.length === 0) return NextResponse.json({ message: 'Your bag is empty' }, { status: 400 });

    const subtotal = items.reduce((s, i) => s + i.subtotal, 0);
    const now = new Date().toISOString();
    const ref = `MC-${Math.floor(100000 + Math.random() * 900000)}`;
    const order = {
        _id: ref,
        user: currentUser()?.email ?? 'guest',
        items,
        shippingAddress,
        totalAmount: subtotal + deliveryFeeFor(shippingAddress?.state, subtotal),
        paymentStatus: 'Paid',
        paymentReference: ref,
        orderStatus: 'Processing',
        paymentId: { paymentMethod: 'M-Pesa' },
        createdAt: now,
        updatedAt: now,
    } as unknown as Order;

    const id = visitorId();
    orders.set(id, [...(orders.get(id) ?? []), order]);
    setLines([]);
    return NextResponse.json({ message: 'Order placed', order });
}
