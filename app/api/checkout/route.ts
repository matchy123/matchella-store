import { NextRequest, NextResponse } from 'next/server';
import { startCheckout } from '@/server/payments';
import { currentCustomer, ownerKey } from '@/server/session';
import { errorResponse } from '@/server/errors';

// POST /api/checkout  { shippingAddress, payPhone }  → creates the order (items held 5 min) and sends the M-Pesa prompt
export async function POST(req: NextRequest) {
    try {
        const { shippingAddress, payPhone } = await req.json();
        return NextResponse.json(await startCheckout(await ownerKey(), shippingAddress, payPhone, await currentCustomer()));
    } catch (err) {
        return errorResponse(err);
    }
}
