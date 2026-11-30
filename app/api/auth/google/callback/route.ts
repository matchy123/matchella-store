import { NextRequest, NextResponse } from 'next/server';
import { finishGoogleSignIn } from '@/server/google';
import { signInWithGoogle } from '@/server/accounts';

export const dynamic = 'force-dynamic';

// GET /api/auth/google/callback?code=&state=  → Google sends the shopper back here
export async function GET(req: NextRequest) {
    const p = req.nextUrl.searchParams;
    if (p.get('error')) return NextResponse.redirect(new URL('/sign-in?error=google-cancelled', req.url));
    try {
        const { profile, returnTo } = await finishGoogleSignIn(p.get('code'), p.get('state'));
        await signInWithGoogle(profile);
        const target = new URL(returnTo, req.url);
        target.searchParams.set('signedin', 'google');
        return NextResponse.redirect(target);
    } catch (err) {
        console.error('[google] sign-in failed', (err as Error)?.message);
        return NextResponse.redirect(new URL('/sign-in?error=google-failed', req.url));
    }
}
