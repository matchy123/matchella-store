import { NextRequest, NextResponse } from 'next/server';
import { listOrders, placeOrder } from '@/server/orders';
import { errorResponse } from '@/server/errors';
import { currentUser, visitorId } from '@/server/session';

export const dynamic = 'force-dynamic';

// GET /api/orders  → orders placed from this browser (sign-in required)
export async function GET() {
    try {
        if (!currentUser()) return NextResponse.json({ message: 'Please sign in to see your orders' }, { status: 401 });
        return NextResponse.json({ orders: await listOrders(visitorId()) });
    } catch (err) {
        return errorResponse(err);
    }
}

// POST /api/orders  { shippingAddress }  → places the order from the bag (demo payment for now)
export async function POST(req: NextRequest) {
    try {
        const { shippingAddress } = await req.json();
        const order = await placeOrder(visitorId(), shippingAddress, currentUser()?.email);
        return NextResponse.json({ message: 'Order placed', order });
    } catch (err) {
        return errorResponse(err);
    }
}
