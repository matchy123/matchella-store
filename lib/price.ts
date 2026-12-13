// Prices: most products have one price; products priced by size (bonnets) have one per size.
import { formatKES } from './format';

type Priced = { price: number; sizePrices?: unknown };

function sizePriceMap(p: Priced): Record<string, number> | null {
    const m = p.sizePrices;
    if (!m || typeof m !== 'object' || Array.isArray(m)) return null;
    const entries = Object.entries(m as Record<string, unknown>).filter((e): e is [string, number] => typeof e[1] === 'number' && e[1] > 0);
    return entries.length ? Object.fromEntries(entries) : null;
}

/** What one item costs in this size. */
export function priceFor(p: Priced, size: string): number {
    return sizePriceMap(p)?.[size] ?? p.price;
}

/** Lowest and highest price across sizes (the same number when there is one price). */
export function priceRange(p: Priced): { min: number; max: number } {
    const values = Object.values(sizePriceMap(p) ?? {});
    return values.length ? { min: Math.min(...values), max: Math.max(...values) } : { min: p.price, max: p.price };
}

/** "KES 2,500", or "From KES 800" when sizes cost differently. */
export function priceLabel(p: Priced): string {
    const { min, max } = priceRange(p);
    return min === max ? formatKES(min) : `From ${formatKES(min)}`;
}
