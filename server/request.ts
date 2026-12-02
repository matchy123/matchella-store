import 'server-only';
import type { NextRequest } from 'next/server';

// The visitor's network address (set by the hosting platform), used for rate limits
export function clientIp(req: NextRequest) {
    return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.ip || 'unknown';
}
