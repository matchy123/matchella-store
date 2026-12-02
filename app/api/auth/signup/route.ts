import { NextRequest, NextResponse } from 'next/server';
import { signUp } from '@/server/accounts';
import { errorResponse } from '@/server/errors';

// POST /api/auth/signup  { firstname, lastname, phoneNumber, email, password }
export async function POST(req: NextRequest) {
    try {
        const customer = await signUp(await req.json());
        return NextResponse.json({ message: `Welcome to Matchella, ${customer.firstName}!`, firstname: customer.firstName });
    } catch (err) {
        return errorResponse(err);
    }
}
