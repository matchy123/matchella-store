import 'server-only';
// The shopping bag, stored per browser ("owner key" cookie).
import type { Prisma } from '@prisma/client';
import { priceFor } from '@/lib/price';
import { prisma } from '@/server/db';
import { productInclude, toProductDTO } from './catalog';
import { StoreError } from './errors';
import { releaseExpiredHolds } from './orders';
import { isAdmin } from './admin-auth';

const cartInclude = {
    items: {
        orderBy: { id: 'asc' },
        include: { variant: { include: { colour: { include: { images: { orderBy: { position: 'asc' } } } }, product: { include: productInclude } } } },
    },
} satisfies Prisma.CartInclude;

type CartRecord = Prisma.CartGetPayload<{ include: typeof cartInclude }>;

function toCartDTO(cart: CartRecord | null) {
    const items = (cart?.items ?? []).map((i) => {
        const product = toProductDTO(i.variant.product);
        const colourImages = i.variant.colour.images.map((img) => img.url);
        return {
            // show the photos of the colour that was chosen
            product: { ...product, images: colourImages.length ? colourImages : product.images },
            quantity: i.quantity,
            size: i.variant.size,
            color: i.variant.colour.name,
            stock: i.variant.stock,
            subtotal: priceFor(product, i.variant.size) * i.quantity,
        };
    });
    const subtotal = items.reduce((sum, i) => sum + i.subtotal, 0);
    // Delivery is confirmed after ordering and paid separately, so the bag total is the items only
    return { _id: cart?.id ?? 'empty', items, subtotal, deliveryFee: 0, totalPrice: subtotal };
}

export async function getCart(ownerKey: string) {
    const cart = await prisma.cart.findUnique({ where: { ownerKey }, include: cartInclude });
    return toCartDTO(cart);
}

async function findVariant(productId: string, color: string, size: string) {
    const variant = await prisma.productVariant.findFirst({
        where: { productId, size, colour: { name: color }, ...(isAdmin() ? {} : { product: { active: true } }) },
    });
    if (!variant) throw new StoreError('This size or colour is not available', 404);
    return variant;
}

export async function addToCart(ownerKey: string, productId: string, color: string, size: string, quantity: number) {
    if (!color || !size) throw new StoreError('Please choose a size and colour');
    if (!Number.isInteger(quantity) || quantity < 1) throw new StoreError('Invalid quantity');
    await releaseExpiredHolds();
    const variant = await findVariant(productId, color, size);
    const cart = await prisma.cart.upsert({ where: { ownerKey }, update: {}, create: { ownerKey } });
    const existing = await prisma.cartItem.findUnique({ where: { cartId_variantId: { cartId: cart.id, variantId: variant.id } } });
    const wanted = (existing?.quantity ?? 0) + quantity;
    if (variant.stock === 0) throw new StoreError('Sorry, this size is sold out');
    if (wanted > variant.stock) throw new StoreError(`Only ${variant.stock} left in this size`);
    await prisma.cartItem.upsert({
        where: { cartId_variantId: { cartId: cart.id, variantId: variant.id } },
        update: { quantity: wanted },
        create: { cartId: cart.id, variantId: variant.id, quantity },
    });
    return getCart(ownerKey);
}

export async function updateCartQuantity(ownerKey: string, productId: string, color: string, size: string, quantity: number) {
    if (!Number.isInteger(quantity) || quantity < 1) throw new StoreError('Invalid quantity');
    const variant = await findVariant(productId, color, size);
    if (quantity > variant.stock) throw new StoreError(`Only ${variant.stock} left in this size`);
    const cart = await prisma.cart.findUnique({ where: { ownerKey } });
    if (cart) await prisma.cartItem.updateMany({ where: { cartId: cart.id, variantId: variant.id }, data: { quantity } });
    return getCart(ownerKey);
}

export async function removeFromCart(ownerKey: string, productId: string, color: string, size: string) {
    const cart = await prisma.cart.findUnique({ where: { ownerKey } });
    if (cart) {
        await prisma.cartItem.deleteMany({
            where: { cartId: cart.id, variant: { productId, size, colour: { name: color } } },
        });
    }
    return getCart(ownerKey);
}

export async function clearCart(ownerKey: string) {
    await prisma.cartItem.deleteMany({ where: { cart: { ownerKey } } });
    return getCart(ownerKey);
}
