import { NextResponse } from 'next/server';
import { currentUser, orders, visitorId } from '@/lib/mock/session';

export const dynamic = 'force-dynamic';

// GET /api/orders/:orderId  → { orders: Order }  (key name kept for the existing frontend)
export function GET(_req: Request, { params }: { params: { orderId: string } }) {
    if (!currentUser()) return NextResponse.json({ message: 'Please sign in to see your orders' }, { status: 401 });
    const order = (orders.get(visitorId()) ?? []).find((o) => o._id === params.orderId);
    if (!order) return NextResponse.json({ message: 'Order not found' }, { status: 404 });
    return NextResponse.json({ orders: order });
}
