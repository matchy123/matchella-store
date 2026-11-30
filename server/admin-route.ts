import 'server-only';
import { NextResponse } from 'next/server';
import { requireAdmin } from './admin-auth';
import { errorResponse } from './errors';

// Wraps an admin API handler: checks the admin session, returns JSON, turns errors into messages
export function adminRoute<Args extends unknown[]>(handler: (...args: Args) => Promise<unknown>) {
    return async (...args: Args) => {
        try {
            requireAdmin();
            return NextResponse.json(await handler(...args));
        } catch (err) {
            return errorResponse(err);
        }
    };
}
