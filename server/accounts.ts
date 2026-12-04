import 'server-only';
// Customer sign-up, sign-in and profile. Guest bag, wishlist and orders are moved into the account.
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from './db';
import { StoreError } from './errors';
import { hashPassword, verifyPassword } from './passwords';
import { endAllSessions, startCustomerSession, visitorId } from './session';
import { allowAttempt, clearAttempts, recordAttempt, tooManyAttempts } from './rate-limit';
import { sendCode, useCode } from './verification';
import type { GoogleProfile } from './google';
import { KENYAN_PHONE_REGEX, KENYAN_PHONE_MESSAGE } from '@/lib/phone';

// letters from any language, plus apostrophes, hyphens and spaces
const NAME_PATTERN = new RegExp("^[\\p{L}' -]+$", 'u');
const name = z.string().trim().min(2, 'Name is too short').max(40).regex(NAME_PATTERN, 'Names can only contain letters');
const passwordRule = z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100)
    .regex(/[a-z]/, 'Password needs a lowercase letter')
    .regex(/[A-Z]/, 'Password needs an uppercase letter')
    .regex(/\d/, 'Password needs a number');
const signUpSchema = z.object({
    firstname: name,
    lastname: name,
    phoneNumber: z.string().transform((v) => v.replace(/\s+/g, '')).pipe(z.string().regex(KENYAN_PHONE_REGEX, KENYAN_PHONE_MESSAGE)),
    email: z.string().trim().toLowerCase().email('Enter a valid email address').max(160),
    password: passwordRule,
});

type CustomerRow = { id: string; firstName: string; lastName: string; email: string; phone: string | null; emailVerifiedAt: Date | null; passwordHash?: string | null; googleId?: string | null };

export function publicProfile(c: CustomerRow) {
    return {
        firstname: c.firstName,
        lastname: c.lastName,
        email: c.email,
        phoneNumber: c.phone ?? '',
        emailVerified: Boolean(c.emailVerifiedAt),
        hasPassword: Boolean(c.passwordHash),
        googleLinked: Boolean(c.googleId),
    };
}

// Moves what this browser collected as a guest into the customer's account
async function adoptGuestData(customerId: string) {
    // never let this block a sign-in: the shopper is already signed in by now
    try {
        await moveGuestData(customerId);
    } catch (err) {
        console.error('[accounts] could not move guest bag/wishlist/orders', (err as Error)?.message);
    }
}

async function moveGuestData(customerId: string) {
    const guestKey = visitorId();
    const accountKey = `customer:${customerId}`;
    await prisma.$transaction(async (tx) => {
        // orders placed as a guest on this browser
        await tx.order.updateMany({ where: { ownerKey: guestKey, customerId: null }, data: { customerId } });

        // wishlist
        const saved = await tx.wishlistItem.findMany({ where: { ownerKey: guestKey } });
        if (saved.length) {
            await tx.wishlistItem.createMany({ data: saved.map((s) => ({ ownerKey: accountKey, productId: s.productId })), skipDuplicates: true });
            await tx.wishlistItem.deleteMany({ where: { ownerKey: guestKey } });
        }

        // bag: add guest items to the account's bag (never more than is in stock)
        const guestCart = await tx.cart.findUnique({ where: { ownerKey: guestKey }, include: { items: { include: { variant: true } } } });
        if (guestCart?.items.length) {
            const cart = await tx.cart.upsert({ where: { ownerKey: accountKey }, update: {}, create: { ownerKey: accountKey } });
            for (const item of guestCart.items) {
                const existing = await tx.cartItem.findUnique({ where: { cartId_variantId: { cartId: cart.id, variantId: item.variantId } } });
                const quantity = Math.min((existing?.quantity ?? 0) + item.quantity, item.variant.stock);
                if (quantity < 1) continue;
                await tx.cartItem.upsert({
                    where: { cartId_variantId: { cartId: cart.id, variantId: item.variantId } },
                    update: { quantity },
                    create: { cartId: cart.id, variantId: item.variantId, quantity },
                });
            }
        }
        if (guestCart) await tx.cart.delete({ where: { id: guestCart.id } });
    });
}

export async function signUp(body: unknown) {
    const result = signUpSchema.safeParse(body);
    if (!result.success) throw new StoreError(result.error.issues[0]?.message ?? 'Please check your details');
    const d = result.data;
    try {
        const customer = await prisma.customer.create({
            data: { firstName: d.firstname, lastName: d.lastname, phone: d.phoneNumber, email: d.email, passwordHash: await hashPassword(d.password) },
        });
        await startCustomerSession(customer.id);
        await adoptGuestData(customer.id);
        // email the 6-digit code; if sending fails the customer can ask for a new code on the next page
        await sendCode(customer, 'VERIFY_EMAIL').catch((e) => console.error('[signup] could not send verification code', e?.message));
        return customer;
    } catch (err) {
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
            throw new StoreError('An account with this email already exists. Try signing in.', 409);
        }
        throw err;
    }
}

// A real hash to check against when the email has no account, so both cases take the same time
let dummyHash: Promise<string> | null = null;
const getDummyHash = () => (dummyHash ??= hashPassword('not-a-real-password'));

const ATTEMPTS = 5;
const WINDOW = 15 * 60 * 1000;

export async function signIn(emailInput: unknown, passwordInput: unknown, clientIp: string) {
    const email = String(emailInput ?? '').trim().toLowerCase();
    const password = String(passwordInput ?? '');
    const keys = [`email:${email}`, `ip:${clientIp}`];
    const blocked = await Promise.all(keys.map((k) => tooManyAttempts(k, k.startsWith('ip:') ? ATTEMPTS * 4 : ATTEMPTS)));
    if (blocked.some(Boolean)) {
        throw new StoreError('Too many attempts. Please wait 15 minutes and try again.', 429);
    }
    const customer = email ? await prisma.customer.findUnique({ where: { email } }) : null;
    // always run the password check so response time doesn't reveal whether the email exists
    const valid = await verifyPassword(password, customer?.passwordHash ?? (await getDummyHash()));
    if (!customer || !valid) {
        await Promise.all(keys.map((k) => recordAttempt(k, WINDOW)));
        // same message whether or not the email has an account; also guides people who signed up with Google
        throw new StoreError('Incorrect email or password. If you signed up with Google, tap Continue with Google, or use Forgot password to set one.', 401);
    }
    await clearAttempts(keys[0]);
    await startCustomerSession(customer.id);
    await adoptGuestData(customer.id);
    return customer;
}

// ───────────── Email verification ─────────────

export async function resendVerification(customer: { id: string; email: string; emailVerifiedAt: Date | null }) {
    if (customer.emailVerifiedAt) throw new StoreError('Your email is already confirmed');
    await sendCode(customer, 'VERIFY_EMAIL');
}

export async function verifyEmail(customer: { id: string; emailVerifiedAt: Date | null }, code: unknown) {
    if (customer.emailVerifiedAt) return;
    await useCode(customer.id, 'VERIFY_EMAIL', String(code ?? ''));
    await prisma.customer.update({ where: { id: customer.id }, data: { emailVerifiedAt: new Date() } });
}

// ───────────── Forgot password ─────────────

// Always answers the same way, so it can't be used to find out which emails have accounts
export async function requestPasswordReset(emailInput: unknown, clientIp: string) {
    const ipKey = `reset-ip:${clientIp}`;
    if (!(await allowAttempt(ipKey, 10, 3_600_000))) throw new StoreError('Too many requests. Please try again in an hour.', 429);
    const email = String(emailInput ?? '').trim().toLowerCase();
    const customer = email ? await prisma.customer.findUnique({ where: { email } }) : null;
    if (customer) {
        await sendCode(customer, 'RESET_PASSWORD').catch((e) => {
            // a "wait a minute" limit is still worth telling the shopper; other failures stay hidden
            if (e instanceof StoreError && e.status === 429) throw e;
            console.error('[reset] could not send code', e?.message);
        });
    }
}

export async function resetPassword(emailInput: unknown, code: unknown, newPassword: unknown) {
    const email = String(emailInput ?? '').trim().toLowerCase();
    const password = passwordRule.safeParse(newPassword);
    if (!password.success) throw new StoreError(password.error.issues[0]?.message ?? 'Choose a stronger password');
    const customer = email ? await prisma.customer.findUnique({ where: { email } }) : null;
    if (!customer) throw new StoreError('That code is not right. Please check your email and try again.');
    await useCode(customer.id, 'RESET_PASSWORD', String(code ?? ''));
    await prisma.customer.update({
        where: { id: customer.id },
        // they proved they own the email, so it's confirmed too
        data: { passwordHash: await hashPassword(password.data), emailVerifiedAt: customer.emailVerifiedAt ?? new Date() },
    });
    // sign out every other device, then sign in here
    await endAllSessions(customer.id);
    await startCustomerSession(customer.id);
    await adoptGuestData(customer.id);
    return customer;
}

// ───────────── Continue with Google ─────────────

export async function signInWithGoogle(profile: GoogleProfile) {
    let customer = await prisma.customer.findUnique({ where: { googleId: profile.sub } });
    if (!customer) {
        const existing = await prisma.customer.findUnique({ where: { email: profile.email } });
        if (existing) {
            // link Google to the existing account, but only if Google has confirmed that email
            if (!profile.emailVerified) throw new StoreError('Please sign in with your password; this Google email is not confirmed.', 400);
            customer = await prisma.customer.update({
                where: { id: existing.id },
                data: { googleId: profile.sub, emailVerifiedAt: existing.emailVerifiedAt ?? new Date() },
            });
        } else {
            customer = await prisma.customer.create({
                data: {
                    email: profile.email,
                    googleId: profile.sub,
                    firstName: profile.firstName,
                    lastName: profile.lastName,
                    emailVerifiedAt: profile.emailVerified ? new Date() : null,
                },
            });
        }
    }
    await startCustomerSession(customer.id);
    await adoptGuestData(customer.id);
    return customer;
}
