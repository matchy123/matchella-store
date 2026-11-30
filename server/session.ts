import 'server-only';
// The browser "owner key" cookie (used for bags, wishlists and orders), plus TEMPORARY demo
// accounts kept in server memory. Demo accounts are replaced by real sign-in in the accounts step.
import { cookies } from 'next/headers';
import { createHash, randomUUID } from 'node:crypto';

export type DemoUser = { firstname: string; lastname: string; phoneNumber: string; email: string; passwordHash: string };

const g = globalThis as any;
export const users: Map<string, DemoUser> = (g.__matchellaUsers ??= new Map());

const VISITOR = 'mc_bag';
const USER = 'mc_user';
const cookieOpts = { httpOnly: true, sameSite: 'lax' as const, path: '/', maxAge: 60 * 60 * 24 * 30 };

export const hashPassword = (p: string) => createHash('sha256').update(p).digest('hex');

// One anonymous id per browser: used for the bag, wishlist and orders
export function visitorId(): string {
    const existing = cookies().get(VISITOR)?.value;
    if (existing) return existing;
    const id = randomUUID();
    cookies().set(VISITOR, id, cookieOpts);
    return id;
}

export function currentUser(): DemoUser | null {
    const email = cookies().get(USER)?.value;
    return email ? users.get(email) ?? null : null;
}

export function signInAs(email: string) {
    cookies().set(USER, email, cookieOpts);
}

export function signOut() {
    cookies().delete(USER);
}
