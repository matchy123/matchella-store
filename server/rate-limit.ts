import 'server-only';
// Limits on repeated attempts (wrong passwords, code requests), stored in the database
// so they hold across restarts and across every server instance (e.g. on Vercel).
import { Prisma } from '@prisma/client';
import { prisma } from './db';

/** True if `key` has already reached `max` attempts in its current window. */
export async function tooManyAttempts(key: string, max: number): Promise<boolean> {
    const row = await prisma.rateLimit.findUnique({ where: { key } });
    return !!row && row.resetAt > new Date() && row.count >= max;
}

/** Counts one attempt for `key`; a new window of `windowMs` starts if the last one ran out. Returns the count. */
export async function recordAttempt(key: string, windowMs: number): Promise<number> {
    const now = new Date();
    for (let attempt = 0; attempt < 3; attempt++) {
        // still inside the window: add one (atomic, so parallel requests all count)
        const bumped = await prisma.rateLimit.updateMany({ where: { key, resetAt: { gt: now } }, data: { count: { increment: 1 } } });
        if (bumped.count === 1) {
            const row = await prisma.rateLimit.findUnique({ where: { key } });
            return row?.count ?? 1;
        }
        // no window yet, or it ran out: start a new one
        try {
            await prisma.rateLimit.upsert({
                where: { key },
                create: { key, count: 1, resetAt: new Date(now.getTime() + windowMs) },
                update: { count: 1, resetAt: new Date(now.getTime() + windowMs) },
            });
            if (Math.random() < 0.02) void cleanUp();
            return 1;
        } catch (err) {
            // another request created it at the same moment: go round and add to it
            if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') continue;
            throw err;
        }
    }
    return Number.MAX_SAFE_INTEGER; // fail closed
}

/** Counts an attempt and says whether it is allowed (at most `max` per window). */
export async function allowAttempt(key: string, max: number, windowMs: number): Promise<boolean> {
    return (await recordAttempt(key, windowMs)) <= max;
}

export async function clearAttempts(key: string) {
    await prisma.rateLimit.deleteMany({ where: { key } });
}

// remove counters whose window ended over a day ago
async function cleanUp() {
    await prisma.rateLimit.deleteMany({ where: { resetAt: { lt: new Date(Date.now() - 86_400_000) } } }).catch(() => {});
}
