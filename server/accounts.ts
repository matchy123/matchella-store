import 'server-only';
// Customer sign-up, sign-in and profile. Guest bag, wishlist and orders are moved into the account.
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from './db';
import { StoreError } from './errors';
import { hashPassword, verifyPassword } from './passwords';
import { startCustomerSession, visitorId } from './session';
import { clearAttempts, recordAttempt, tooManyAttempts } from './rate-limit';
import { KENYAN_PHONE_REGEX, KENYAN_PHONE_MESSAGE } from '@/lib/phone';

// letters from any language, plus apostrophes, hyphens and spaces
const NAME_PATTERN = new RegExp("^[\\p{L}' -]+$", 'u');
const name = z.string().trim().min(2, 'Name is too short').max(40).regex(NAME_PATTERN, 'Names can only contain letters');
const signUpSchema = z.object({
    firstname: name,
    lastname: name,
    phoneNumber: z.string().transform((v) => v.replace(/\s+/g, '')).pipe(z.string().regex(KENYAN_PHONE_REGEX, KENYAN_PHONE_MESSAGE)),
    email: z.string().trim().toLowerCase().email('Enter a valid email address').max(160),
    password: z
        .string()
        .min(8, 'Password must be at least 8 characters')
        .max(100)
        .regex(/[a-z]/, 'Password needs a lowercase letter')
        .regex(/[A-Z]/, 'Password needs an uppercase letter')
        .regex(/\d/, 'Password needs a number'),
});

export function publicProfile(c: { firstName: string; lastName: string; email: string; phone: string }) {
    return { firstname: c.firstName, lastname: c.lastName, email: c.email, phoneNumber: c.phone };
}

// Moves what this browser collected as a guest into the customer's account
async function adoptGuestData(customerId: string) {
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
    if (keys.some((k) => tooManyAttempts(k, k.startsWith('ip:') ? ATTEMPTS * 4 : ATTEMPTS, WINDOW))) {
        throw new StoreError('Too many attempts. Please wait 15 minutes and try again.', 429);
    }
    const customer = email ? await prisma.customer.findUnique({ where: { email } }) : null;
    // always run the password check so response time doesn't reveal whether the email exists
    const valid = await verifyPassword(password, customer?.passwordHash ?? (await getDummyHash()));
    if (!customer || !valid) {
        keys.forEach((k) => recordAttempt(k, WINDOW));
        throw new StoreError('Incorrect email or password', 401);
    }
    clearAttempts(keys[0]);
    await startCustomerSession(customer.id);
    await adoptGuestData(customer.id);
    return customer;
}
