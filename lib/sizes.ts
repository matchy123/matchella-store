// Size lists, in display order. Pajamas: one list per audience. Accessories: one list per category.
import sizes from './sizes.json';

export type AudienceKey = keyof typeof sizes;
export const ONE_SIZE = 'One Size';

const accessorySizes: Record<string, string[]> = sizes.ACCESSORIES;
export const ALL_SIZES = [...sizes.WOMEN, ...sizes.KIDS, ...Array.from(new Set(Object.values(accessorySizes).flat()))];

/** The sizes a product in this category is stocked in. */
export function sizesFor(audience: string, categorySlug: string): string[] {
    if (audience === 'ACCESSORIES') return accessorySizes[categorySlug] ?? [ONE_SIZE];
    return audience === 'KIDS' ? sizes.KIDS : sizes.WOMEN;
}

export function sortSizes(list: string[]): string[] {
    return [...list].sort((a, b) => ALL_SIZES.indexOf(a) - ALL_SIZES.indexOf(b));
}

/** "Size XL" for most items; just "One size" for one-size items like scrunchies. */
export function sizeLabel(size: string): string {
    return size === ONE_SIZE ? 'One size' : `Size ${size}`;
}

/** Categories where each size has its own price (bonnets: Medium and Large cost differently). */
export function pricedBySize(audience: string, categorySlug: string): boolean {
    return audience === 'ACCESSORIES' && categorySlug === 'bonnets';
}
