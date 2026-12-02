import { NextRequest, NextResponse } from 'next/server';
import { requestPasswordReset } from '@/server/accounts';
import { errorResponse } from '@/server/errors';
import { clientIp } from '@/server/request';

// POST /api/auth/forgot-password  { email }  → same answer whether or not the email has an account
export async function POST(req: NextRequest) {
    try {
        const { email } = await req.json();
        await requestPasswordReset(email, clientIp(req));
        return NextResponse.json({ message: 'If an account exists for that email, we have sent it a code.' });
    } catch (err) {
        return errorResponse(err);
    }
}
