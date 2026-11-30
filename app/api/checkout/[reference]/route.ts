import { NextResponse } from 'next/server';
import { paidOrderSummary, paymentStatus } from '@/server/payments';
import { ownerKey } from '@/server/session';
import { errorResponse } from '@/server/errors';

export const dynamic = 'force-dynamic';

// GET /api/checkout/:reference  → payment status while the customer pays (pending / paid / failed / expired)
export async function GET(_req: Request, { params }: { params: { reference: string } }) {
    try {
        const owner = await ownerKey();
        const status = await paymentStatus(owner, params.reference);
        const order = status.state === 'paid' ? await paidOrderSummary(owner, params.reference) : null;
        return NextResponse.json({ ...status, order });
    } catch (err) {
        return errorResponse(err);
    }
}
