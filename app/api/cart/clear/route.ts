import { cartJson, setLines } from '@/lib/mock/cart';

// DELETE /api/cart/clear
export function DELETE() {
    setLines([]);
    return cartJson('Your bag is empty');
}
