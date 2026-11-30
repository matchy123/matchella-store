import { NextRequest, NextResponse } from 'next/server';
import { retryPayment } from '@/server/payments';
import { ownerKey } from '@/server/session';
import { errorResponse } from '@/server/errors';

// POST /api/checkout/:reference/retry  { payPhone }  → sends a new M-Pesa prompt
export async function POST(req: NextRequest, { params }: { params: { reference: string } }) {
    try {
        const { payPhone } = await req.json();
        return NextResponse.json(await retryPayment(await ownerKey(), params.reference, payPhone));
    } catch (err) {
        return errorResponse(err);
    }
}
