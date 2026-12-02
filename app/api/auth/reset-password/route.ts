import { NextRequest, NextResponse } from 'next/server';
import { resetPassword } from '@/server/accounts';
import { errorResponse } from '@/server/errors';

// POST /api/auth/reset-password  { email, code, password }
export async function POST(req: NextRequest) {
    try {
        const { email, code, password } = await req.json();
        const customer = await resetPassword(email, code, password);
        return NextResponse.json({ message: 'Password changed. You are signed in.', firstname: customer.firstName });
    } catch (err) {
        return errorResponse(err);
    }
}
