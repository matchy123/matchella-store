import { NextResponse } from 'next/server';
import { listOrders } from '@/server/orders';
import { errorResponse } from '@/server/errors';
import { currentCustomer } from '@/server/session';

export const dynamic = 'force-dynamic';

// GET /api/orders  → the signed-in customer's orders (new orders are placed through /api/checkout)
export async function GET() {
    try {
        const customer = await currentCustomer();
        if (!customer) return NextResponse.json({ message: 'Please sign in to see your orders' }, { status: 401 });
        return NextResponse.json({ orders: await listOrders(customer.id) });
    } catch (err) {
        return errorResponse(err);
    }
}
