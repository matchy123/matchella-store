import { NextRequest, NextResponse } from 'next/server';
import { signIn } from '@/server/accounts';
import { errorResponse } from '@/server/errors';

// POST /api/auth/signin  { email, password }
export async function POST(req: NextRequest) {
    try {
        const { email, password } = await req.json();
        const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.ip || 'unknown';
        const customer = await signIn(email, password, ip);
        return NextResponse.json({ message: `Welcome back, ${customer.firstName}!`, firstname: customer.firstName });
    } catch (err) {
        return errorResponse(err);
    }
}
