import 'server-only';
// Who is shopping: an anonymous browser id (for guests) and, once signed in, the customer's session.
import { cache } from 'react';
import { cookies } from 'next/headers';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { prisma } from './db';

const VISITOR = 'mc_bag';
const SESSION = 'mc_session';
const SESSION_DAYS = 30;

const baseCookie = { httpOnly: true, sameSite: 'lax' as const, path: '/', secure: process.env.NODE_ENV === 'production' };
const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

// One anonymous id per browser: used for a guest's bag, wishlist and orders
export function visitorId(): string {
    const existing = cookies().get(VISITOR)?.value;
    if (existing) return existing;
    const id = randomUUID();
    cookies().set(VISITOR, id, { ...baseCookie, maxAge: 60 * 60 * 24 * 365 });
    return id;
}

// The signed-in customer, or null (looked up once per request)
export const currentCustomer = cache(async () => {
    const token = cookies().get(SESSION)?.value;
    if (!token) return null;
    const session = await prisma.session.findUnique({ where: { tokenHash: sha256(token) }, include: { customer: true } });
    if (!session || session.expiresAt < new Date()) return null;
    return session.customer;
});

// Whose bag and wishlist to use: the account when signed in, otherwise this browser
export async function ownerKey(): Promise<string> {
    const customer = await currentCustomer();
    return customer ? `customer:${customer.id}` : visitorId();
}

export async function startCustomerSession(customerId: string) {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
    await prisma.session.create({ data: { tokenHash: sha256(token), customerId, expiresAt } });
    cookies().set(SESSION, token, { ...baseCookie, expires: expiresAt });
    // tidy up this customer's expired sessions
    await prisma.session.deleteMany({ where: { customerId, expiresAt: { lt: new Date() } } });
}

// Signs the customer out everywhere (used after a password reset)
export async function endAllSessions(customerId: string) {
    await prisma.session.deleteMany({ where: { customerId } });
}

export async function endCustomerSession() {
    const token = cookies().get(SESSION)?.value;
    if (token) await prisma.session.deleteMany({ where: { tokenHash: sha256(token) } });
    cookies().delete(SESSION);
}
