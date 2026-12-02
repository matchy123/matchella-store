import { NextResponse } from 'next/server';
import { resendVerification } from '@/server/accounts';
import { currentCustomer } from '@/server/session';
import { errorResponse } from '@/server/errors';

// POST /api/auth/verify-email/resend
export async function POST() {
    try {
        const customer = await currentCustomer();
        if (!customer) return NextResponse.json({ message: 'Please sign in first' }, { status: 401 });
        await resendVerification(customer);
        return NextResponse.json({ message: `We sent a new code to ${customer.email}` });
    } catch (err) {
        return errorResponse(err);
    }
}
