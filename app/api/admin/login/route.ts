import { NextRequest, NextResponse } from 'next/server';
import { checkAdminPassword, startAdminSession } from '@/server/admin-auth';
import { errorResponse } from '@/server/errors';

// POST /api/admin/login  { password }
export async function POST(req: NextRequest) {
    try {
        const { password } = await req.json();
        checkAdminPassword(String(password ?? ''));
        startAdminSession();
        return NextResponse.json({ ok: true });
    } catch (err) {
        // slow down repeated guessing a little
        await new Promise((r) => setTimeout(r, 600));
        return errorResponse(err);
    }
}
