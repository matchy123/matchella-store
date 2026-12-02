import 'server-only';
// "Continue with Google" (OAuth 2.0 authorization code flow with PKCE and a state check).
import { cookies } from 'next/headers';
import { createHash, randomBytes } from 'node:crypto';
import { siteConfig } from '@/lib/site';
import { StoreError } from './errors';

const FLOW_COOKIE = 'mc_google_flow';
const base64url = (b: Buffer) => b.toString('base64url');

export const googleConfigured = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
export const googleRedirectUri = () => `${siteConfig.url}/api/auth/google/callback`;

// Only allow returning to a page on this site
export function safeReturnTo(value: string | null | undefined) {
    return value && value.startsWith('/') && !value.startsWith('//') ? value : '/';
}

// Step 1: send the shopper to Google, remembering a random state + PKCE verifier in a short-lived cookie
export function googleAuthUrl(returnTo: string) {
    if (!googleConfigured()) throw new StoreError('Google sign-in is not set up yet', 503);
    const state = base64url(randomBytes(24));
    const verifier = base64url(randomBytes(32));
    const challenge = base64url(createHash('sha256').update(verifier).digest());
    cookies().set(FLOW_COOKIE, JSON.stringify({ state, verifier, returnTo: safeReturnTo(returnTo) }), {
        httpOnly: true,
        sameSite: 'lax', // must survive the redirect back from Google
        secure: process.env.NODE_ENV === 'production',
        path: '/api/auth/google',
        maxAge: 10 * 60,
    });
    const params = new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID!,
        redirect_uri: googleRedirectUri(),
        response_type: 'code',
        scope: 'openid email profile',
        state,
        code_challenge: challenge,
        code_challenge_method: 'S256',
        prompt: 'select_account',
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
}

export type GoogleProfile = { sub: string; email: string; emailVerified: boolean; firstName: string; lastName: string };

// Step 2: Google sends the shopper back with a code; check the state and swap the code for their profile
export async function finishGoogleSignIn(code: string | null, state: string | null) {
    const raw = cookies().get(FLOW_COOKIE)?.value;
    cookies().delete({ name: FLOW_COOKIE, path: '/api/auth/google' });
    let flow: { state: string; verifier: string; returnTo: string } | null = null;
    try {
        flow = raw ? JSON.parse(raw) : null;
    } catch {
        flow = null;
    }
    if (!flow || !code || !state || state !== flow.state) throw new StoreError('Google sign-in expired. Please try again.', 400);

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            code,
            client_id: process.env.GOOGLE_CLIENT_ID!,
            client_secret: process.env.GOOGLE_CLIENT_SECRET!,
            redirect_uri: googleRedirectUri(),
            grant_type: 'authorization_code',
            code_verifier: flow.verifier,
        }),
    });
    const tokens = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tokens.access_token) {
        console.error('[google] token exchange failed', tokenRes.status, tokens?.error);
        throw new StoreError('Google sign-in failed. Please try again.', 502);
    }

    // Ask Google (over HTTPS, with the token Google just gave us) who the shopper is
    const infoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers: { Authorization: `Bearer ${tokens.access_token}` } });
    const info = await infoRes.json().catch(() => ({}));
    if (!infoRes.ok || !info.sub || !info.email) throw new StoreError('Google sign-in failed. Please try again.', 502);

    const profile: GoogleProfile = {
        sub: String(info.sub),
        email: String(info.email).toLowerCase(),
        emailVerified: info.email_verified === true,
        firstName: String(info.given_name ?? info.name ?? 'Customer').slice(0, 40),
        lastName: String(info.family_name ?? '').slice(0, 40),
    };
    return { profile, returnTo: flow.returnTo };
}
