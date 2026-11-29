import { NextResponse } from 'next/server';
import { visitorId, wishlists } from '@/lib/mock/session';
import { products } from '@/lib/mock/products';

// POST /api/favorite-products/:id/save  → toggles the item in the wishlist
export function POST(_req: Request, { params }: { params: { id: string } }) {
    if (!products.some((p) => p._id === params.id)) return NextResponse.json({ message: 'Product not found' }, { status: 404 });
    const id = visitorId();
    const set = wishlists.get(id) ?? new Set<string>();
    const saved = !set.has(params.id);
    if (saved) set.add(params.id);
    else set.delete(params.id);
    wishlists.set(id, set);
    return NextResponse.json({ saved, message: saved ? 'Saved to your wishlist' : 'Removed from your wishlist' });
}
