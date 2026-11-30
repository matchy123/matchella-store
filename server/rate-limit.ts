import 'server-only';
// Simple in-memory limit on repeated attempts (e.g. wrong passwords).
// Resets when the server restarts; on multiple servers a shared store (e.g. Redis) would be needed.
const hits: Map<string, { count: number; resetAt: number }> = ((globalThis as any).__matchellaHits ??= new Map());

export function tooManyAttempts(key: string, max: number, windowMs: number): boolean {
    const now = Date.now();
    const entry = hits.get(key);
    if (!entry || entry.resetAt < now) return false;
    return entry.count >= max;
}

export function recordAttempt(key: string, windowMs: number) {
    const now = Date.now();
    const entry = hits.get(key);
    if (!entry || entry.resetAt < now) hits.set(key, { count: 1, resetAt: now + windowMs });
    else entry.count++;
}

export function clearAttempts(key: string) {
    hits.delete(key);
}
