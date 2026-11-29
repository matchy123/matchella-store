// TEMPORARY in-memory bag used until the real backend exists (build phase B).
// Each visitor gets a cookie id; bags live in server memory and reset when the server restarts.
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { products } from './products';
import { deliveryFeeFor } from '@/lib/delivery';

type Line = { productId: string; size: string; color: string; quantity: number };

const store: Map<string, Line[]> = ((globalThis as any).__matchellaCarts ??= new Map());
const COOKIE = 'mc_bag';

function bagId(): string {
    const existing = cookies().get(COOKIE)?.value;
    if (existing) return existing;
    const id = crypto.randomUUID();
    cookies().set(COOKIE, id, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30 });
    return id;
}

export function getLines(): Line[] {
    const id = bagId();
    if (!store.has(id)) store.set(id, []);
    return store.get(id)!;
}

export function setLines(lines: Line[]) {
    store.set(bagId(), lines);
}

export function findProduct(id: string) {
    return products.find((p) => p._id === id);
}

// Shape matches the Cart type the frontend already expects
export function cartJson(message?: string, status = 200) {
    const lines = getLines();
    const items = lines
        .map((l) => {
            const product = findProduct(l.productId);
            if (!product) return null;
            return { product, quantity: l.quantity, size: l.size, color: l.color, subtotal: product.price * l.quantity };
        })
        .filter(Boolean) as { subtotal: number }[];
    const subtotal = items.reduce((sum, i) => sum + i.subtotal, 0);
    const deliveryFee = deliveryFeeFor('Nairobi', subtotal);
    return NextResponse.json(
        { message, cart: { _id: 'sample-bag', items, subtotal, deliveryFee, totalPrice: subtotal + deliveryFee } },
        { status }
    );
}
