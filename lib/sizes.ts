// Size lists per audience, in display order. Shared with the database seed (prisma/seed.mjs).
import sizes from './sizes.json';

export type AudienceKey = keyof typeof sizes;
export const SIZES: Record<AudienceKey, string[]> = sizes;
export const ALL_SIZES = [...sizes.WOMEN, ...sizes.KIDS];

export function sortSizes(list: string[]): string[] {
    return [...list].sort((a, b) => ALL_SIZES.indexOf(a) - ALL_SIZES.indexOf(b));
}
