import 'server-only';
// 6-digit email codes for confirming an email address and resetting a password.
import { createHash, randomInt } from 'node:crypto';
import type { CodePurpose } from '@prisma/client';
import { prisma } from './db';
import { StoreError } from './errors';
import { codeEmail, sendEmail } from './email';
import { recordAttempt, tooManyAttempts } from './rate-limit';

const CODE_MINUTES = 10;
const MAX_TRIES = 5;
const hashCode = (customerId: string, code: string) => createHash('sha256').update(`${customerId}:${code}`).digest('hex');

const COPY: Record<CodePurpose, { subject: string; heading: string; intro: string }> = {
    VERIFY_EMAIL: {
        subject: '{code} is your Matchella verification code',
        heading: 'Confirm your email',
        intro: 'Enter this code on the Matchella website to confirm your email address.',
    },
    RESET_PASSWORD: {
        subject: '{code} is your Matchella password reset code',
        heading: 'Reset your password',
        intro: 'Enter this code on the Matchella website to choose a new password.',
    },
};

// Creates a fresh code (older unused codes stop working) and emails it
export async function sendCode(customer: { id: string; email: string }, purpose: CodePurpose) {
    // at most one code a minute, and 6 an hour, per customer
    const minuteKey = `code-min:${purpose}:${customer.id}`;
    const hourKey = `code-hour:${purpose}:${customer.id}`;
    if (tooManyAttempts(minuteKey, 1, 60_000)) throw new StoreError('Please wait a minute before asking for another code.', 429);
    if (tooManyAttempts(hourKey, 6, 3_600_000)) throw new StoreError('Too many codes requested. Please try again in an hour.', 429);
    recordAttempt(minuteKey, 60_000);
    recordAttempt(hourKey, 3_600_000);

    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    await prisma.$transaction([
        prisma.verificationCode.updateMany({ where: { customerId: customer.id, purpose, usedAt: null }, data: { usedAt: new Date() } }),
        prisma.verificationCode.create({
            data: { customerId: customer.id, purpose, codeHash: hashCode(customer.id, code), expiresAt: new Date(Date.now() + CODE_MINUTES * 60_000) },
        }),
    ]);
    const copy = COPY[purpose];
    const { html, text } = codeEmail({
        heading: copy.heading,
        intro: copy.intro,
        code,
        footer: `The code expires in ${CODE_MINUTES} minutes. If you didn't ask for it, you can ignore this email.`,
    });
    // code in the subject so it shows in phone notifications
    await sendEmail({ to: customer.email, subject: copy.subject.replace('{code}', code), html, text });
}

// Checks a code; it can be used once, within 15 minutes, with at most 5 tries
export async function useCode(customerId: string, purpose: CodePurpose, code: string) {
    const clean = String(code ?? '').replace(/\D/g, '');
    const row = await prisma.verificationCode.findFirst({
        where: { customerId, purpose, usedAt: null },
        orderBy: { createdAt: 'desc' },
    });
    if (!row || row.expiresAt < new Date()) throw new StoreError('This code has expired. Please ask for a new one.');
    if (row.attempts >= MAX_TRIES) throw new StoreError('Too many wrong codes. Please ask for a new one.', 429);
    if (row.codeHash !== hashCode(customerId, clean)) {
        await prisma.verificationCode.update({ where: { id: row.id }, data: { attempts: { increment: 1 } } });
        throw new StoreError('That code is not right. Please check your email and try again.');
    }
    await prisma.verificationCode.update({ where: { id: row.id }, data: { usedAt: new Date() } });
}
