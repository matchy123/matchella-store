import { cartJson } from '@/lib/mock/cart';

export const dynamic = 'force-dynamic';

// GET /api/cart
export function GET() {
    return cartJson();
}
