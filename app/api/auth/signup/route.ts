import { NextRequest, NextResponse } from 'next/server';
import { hashPassword, signInAs, users } from '@/lib/mock/session';

// POST /api/auth/signup  (DEMO: in-memory accounts)
export async function POST(req: NextRequest) {
    const { firstname, lastname, phoneNumber, email, password } = await req.json();
    const key = String(email ?? '').trim().toLowerCase();
    if (!key || !password || !firstname) return NextResponse.json({ message: 'Please fill in all fields' }, { status: 400 });
    if (users.has(key)) return NextResponse.json({ message: 'An account with this email already exists' }, { status: 409 });
    users.set(key, { firstname, lastname, phoneNumber, email: key, passwordHash: hashPassword(password) });
    signInAs(key);
    return NextResponse.json({ message: `Welcome to Matchella, ${firstname}!`, firstname });
}
