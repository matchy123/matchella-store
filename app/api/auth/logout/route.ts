import { NextResponse } from 'next/server';
import { signOut } from '@/server/session';

// POST /api/auth/logout
export function POST() {
    signOut();
    return NextResponse.json({ message: 'You have been signed out' });
}
