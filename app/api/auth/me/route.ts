import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/mock/session';

export const dynamic = 'force-dynamic';

// GET /api/auth/me  → the signed-in user (without the password hash)
export function GET() {
    const user = currentUser();
    if (!user) return NextResponse.json({ message: 'Not signed in' }, { status: 401 });
    const { passwordHash: _omit, ...profile } = user;
    return NextResponse.json({ user: profile });
}
