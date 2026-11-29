import { NextResponse } from 'next/server';
import { signOut } from '@/lib/mock/session';

// POST /api/auth/logout
export function POST() {
    signOut();
    return NextResponse.json({ message: 'You have been signed out' });
}
