import 'server-only';
// Saved products, stored per browser ("owner key" cookie).
import { prisma } from '@/server/db';
import { productInclude, toProductDTO } from './catalog';
import { StoreError } from './errors';

export async function listWishlist(ownerKey: string) {
    const items = await prisma.wishlistItem.findMany({
        where: { ownerKey, product: { active: true } },
        orderBy: { createdAt: 'desc' },
        include: { product: { include: productInclude } },
    });
    return items.map((i) => toProductDTO(i.product));
}

// Adds the product if it isn't saved yet, otherwise removes it
export async function toggleWishlist(ownerKey: string, productId: string) {
    const product = await prisma.product.findFirst({ where: { id: productId, active: true }, select: { id: true } });
    if (!product) throw new StoreError('Product not found', 404);
    const existing = await prisma.wishlistItem.findUnique({ where: { ownerKey_productId: { ownerKey, productId } } });
    if (existing) {
        await prisma.wishlistItem.delete({ where: { id: existing.id } });
        return { saved: false, message: 'Removed from your wishlist' };
    }
    await prisma.wishlistItem.create({ data: { ownerKey, productId } });
    return { saved: true, message: 'Saved to your wishlist' };
}
