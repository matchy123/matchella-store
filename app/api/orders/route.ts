import { NextRequest, NextResponse } from 'next/server';
import { listOrders, placeOrder } from '@/server/orders';
import { errorResponse } from '@/server/errors';
import { currentCustomer, ownerKey } from '@/server/session';

export const dynamic = 'force-dynamic';

// GET /api/orders  → the signed-in customer's orders
export async function GET() {
    try {
        const customer = await currentCustomer();
        if (!customer) return NextResponse.json({ message: 'Please sign in to see your orders' }, { status: 401 });
        return NextResponse.json({ orders: await listOrders(customer.id) });
    } catch (err) {
        return errorResponse(err);
    }
}

// POST /api/orders  { shippingAddress }  → places the order from the bag (demo payment for now)
export async function POST(req: NextRequest) {
    try {
        const { shippingAddress } = await req.json();
        const order = await placeOrder(await ownerKey(), shippingAddress, await currentCustomer());
        return NextResponse.json({ message: 'Order placed', order });
    } catch (err) {
        return errorResponse(err);
    }
}
