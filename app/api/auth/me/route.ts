import { NextResponse } from 'next/server';
import { currentCustomer } from '@/server/session';
import { publicProfile } from '@/server/accounts';
import { errorResponse } from '@/server/errors';

export const dynamic = 'force-dynamic';

// GET /api/auth/me  → the signed-in customer's details
export async function GET() {
    try {
        const customer = await currentCustomer();
        if (!customer) return NextResponse.json({ message: 'Not signed in' }, { status: 401 });
        return NextResponse.json({ user: publicProfile(customer) });
    } catch (err) {
        return errorResponse(err);
    }
}
