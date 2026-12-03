import { NextResponse } from 'next/server';
import { currentCustomer } from '@/server/session';
import { publicProfile } from '@/server/accounts';
import { errorResponse } from '@/server/errors';
import { emailConfigured } from '@/server/email';

export const dynamic = 'force-dynamic';

// GET /api/auth/me  → the signed-in customer's details
export async function GET() {
    try {
        const customer = await currentCustomer();
        if (!customer) return NextResponse.json({ message: 'Not signed in' }, { status: 401 });
        // canConfirmEmail: false while no email service is set up, so the site doesn't offer a code that never arrives
        return NextResponse.json({ user: { ...publicProfile(customer), canConfirmEmail: emailConfigured() } });
    } catch (err) {
        return errorResponse(err);
    }
}
