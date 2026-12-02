import { NextResponse } from 'next/server';
import { getOrder } from '@/server/orders';
import { errorResponse } from '@/server/errors';
import { currentCustomer } from '@/server/session';

export const dynamic = 'force-dynamic';

// GET /api/orders/:reference  → { orders: Order }  (key name kept for the existing frontend)
export async function GET(_req: Request, { params }: { params: { orderId: string } }) {
    try {
        const customer = await currentCustomer();
        if (!customer) return NextResponse.json({ message: 'Please sign in to see your orders' }, { status: 401 });
        const order = await getOrder(customer.id, params.orderId);
        if (!order) return NextResponse.json({ message: 'Order not found' }, { status: 404 });
        return NextResponse.json({ orders: order });
    } catch (err) {
        return errorResponse(err);
    }
}
