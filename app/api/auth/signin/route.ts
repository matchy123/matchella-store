import { NextRequest, NextResponse } from 'next/server';
import { hashPassword, signInAs, users } from '@/lib/mock/session';

// POST /api/auth/signin  (DEMO: in-memory accounts)
export async function POST(req: NextRequest) {
    const { email, password } = await req.json();
    const user = users.get(String(email ?? '').trim().toLowerCase());
    if (!user || user.passwordHash !== hashPassword(String(password ?? ''))) {
        return NextResponse.json({ message: 'Incorrect email or password' }, { status: 401 });
    }
    signInAs(user.email);
    return NextResponse.json({ message: `Welcome back, ${user.firstname}!`, firstname: user.firstname });
}
