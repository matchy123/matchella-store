import { NextRequest, NextResponse } from 'next/server';
import { verifyEmail } from '@/server/accounts';
import { currentCustomer } from '@/server/session';
import { errorResponse } from '@/server/errors';

// POST /api/auth/verify-email  { code }
export async function POST(req: NextRequest) {
    try {
        const customer = await currentCustomer();
        if (!customer) return NextResponse.json({ message: 'Please sign in first' }, { status: 401 });
        const { code } = await req.json();
        await verifyEmail(customer, code);
        return NextResponse.json({ message: 'Email confirmed. Thank you!' });
    } catch (err) {
        return errorResponse(err);
    }
}
