import { NextResponse } from 'next/server';
import { endCustomerSession } from '@/server/session';
import { errorResponse } from '@/server/errors';

// POST /api/auth/logout
export async function POST() {
    try {
        await endCustomerSession();
        return NextResponse.json({ message: 'You have been signed out' });
    } catch (err) {
        return errorResponse(err);
    }
}
