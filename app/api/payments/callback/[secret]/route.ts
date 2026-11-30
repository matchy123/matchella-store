import { NextRequest, NextResponse } from 'next/server';
import { createHash, timingSafeEqual } from 'node:crypto';
import { handleCallback } from '@/server/payments';

export const dynamic = 'force-dynamic';

const digest = (s: string) => createHash('sha256').update(s).digest();

// POST /api/payments/callback/:secret  → Safaricom reports the result of an STK prompt here.
// The secret in the address makes it unguessable; anything else gets a plain 404.
export async function POST(req: NextRequest, { params }: { params: { secret: string } }) {
    const expected = process.env.MPESA_CALLBACK_SECRET ?? '';
    if (!expected || !timingSafeEqual(digest(params.secret), digest(expected))) {
        return NextResponse.json({ message: 'Not found' }, { status: 404 });
    }
    try {
        await handleCallback(await req.json());
    } catch (err) {
        // still answer 200 so Safaricom doesn't keep retrying; the status check will catch up
        console.error('[payments] callback handling failed', (err as Error).message);
    }
    return NextResponse.json({ ResultCode: 0, ResultDesc: 'Accepted' });
}
