import { NextResponse } from 'next/server';
import { visitorId, wishlists } from '@/lib/mock/session';
import { products } from '@/lib/mock/products';

export const dynamic = 'force-dynamic';

// GET /api/favorite-products  → { favoriteProducts: { savedItems: Product[] } }
export function GET() {
    const ids = wishlists.get(visitorId()) ?? new Set<string>();
    const savedItems = products.filter((p) => ids.has(p._id));
    return NextResponse.json({ favoriteProducts: { savedItems } });
}
