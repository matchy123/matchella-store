import { NextRequest, NextResponse } from 'next/server';
import { googleAuthUrl, googleConfigured } from '@/server/google';

export const dynamic = 'force-dynamic';

// GET /api/auth/google?returnTo=/checkout  → sends the shopper to Google
export function GET(req: NextRequest) {
    if (!googleConfigured()) return NextResponse.redirect(new URL('/sign-in?error=google-unavailable', req.url));
    return NextResponse.redirect(googleAuthUrl(req.nextUrl.searchParams.get('returnTo') ?? '/'));
}
