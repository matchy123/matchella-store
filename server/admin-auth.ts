import 'server-only';
// Admin sign-in: one shared password (ADMIN_PASSWORD) and a signed, expiring session cookie.
import { cookies } from 'next/headers';
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { StoreError } from './errors';

const COOKIE = 'mc_admin';
const SESSION_HOURS = 12;

const secret = () => process.env.ADMIN_SESSION_SECRET ?? '';
export const adminConfigured = () => Boolean(process.env.ADMIN_PASSWORD && secret());

const sign = (value: string) => createHmac('sha256', secret()).update(value).digest('hex');

function safeEqual(a: string, b: string) {
    // compare fixed-length hashes so the check takes the same time for any input
    const ha = createHash('sha256').update(a).digest();
    const hb = createHash('sha256').update(b).digest();
    return timingSafeEqual(ha, hb);
}

export function checkAdminPassword(password: string) {
    if (!adminConfigured()) throw new StoreError('Admin sign-in is not set up yet (ADMIN_PASSWORD missing)', 503);
    if (!safeEqual(password, process.env.ADMIN_PASSWORD!)) throw new StoreError('Incorrect password', 401);
}

export function startAdminSession() {
    const expires = Date.now() + SESSION_HOURS * 60 * 60 * 1000;
    const value = `${expires}.${sign(String(expires))}`;
    cookies().set(COOKIE, value, {
        httpOnly: true,
        sameSite: 'strict',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: SESSION_HOURS * 60 * 60,
    });
}

export function endAdminSession() {
    cookies().delete(COOKIE);
}

export function isAdmin(): boolean {
    if (!adminConfigured()) return false;
    const value = cookies().get(COOKIE)?.value;
    if (!value) return false;
    const [expires, signature] = value.split('.');
    if (!expires || !signature || Number(expires) < Date.now()) return false;
    return safeEqual(signature, sign(expires));
}

export function requireAdmin() {
    if (!isAdmin()) throw new StoreError('Please sign in to the admin page', 401);
}
