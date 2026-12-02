import { NextResponse } from 'next/server';
import { endAdminSession } from '@/server/admin-auth';

// POST /api/admin/logout
export function POST() {
    endAdminSession();
    return NextResponse.json({ ok: true });
}
