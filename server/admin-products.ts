import 'server-only';
// Admin: create, edit and list products with their colours, photos and stock per size.
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from './db';
import { StoreError } from './errors';
import { sizesFor, pricedBySize } from '@/lib/sizes';

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const colourSchema = z.object({
    id: z.string().optional(),
    name: z.string().trim().min(1, 'Every colour needs a name').max(40),
    hex: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Pick a swatch colour'),
    images: z.array(z.string().trim().min(1)).max(12),
    stock: z.record(z.string(), z.number().int().min(0).max(100000)),
});

export const productSchema = z.object({
    name: z.string().trim().min(2, 'Name is too short').max(120),
    slug: z.string().trim().max(140).optional(),
    description: z.string().trim().min(10, 'Add a short description').max(4000),
    price: z.number().int('Price must be a whole number').positive('Price must be above 0').max(1_000_000),
    categoryId: z.string().min(1, 'Choose a category'),
    // only for categories priced by size (bonnets): { Medium: 800, Large: 1000 }
    sizePrices: z.record(z.string(), z.number().int('Prices must be whole numbers').positive('Each size needs a price above 0').max(1_000_000)).optional(),
    active: z.boolean(),
    colours: z.array(colourSchema).min(1, 'Add at least one colour').max(20),
});
export type ProductInput = z.infer<typeof productSchema>;

export function parseProduct(body: unknown): ProductInput {
    const result = productSchema.safeParse(body);
    if (!result.success) throw new StoreError(result.error.issues[0]?.message ?? 'Please check the form');
    const names = result.data.colours.map((c) => c.name.toLowerCase());
    if (new Set(names).size !== names.length) throw new StoreError('Each colour name can only be used once');
    return result.data;
}

async function uniqueSlug(base: string, ignoreId?: string) {
    const root = slugify(base) || 'product';
    for (let n = 1; n < 100; n++) {
        const candidate = n === 1 ? root : `${root}-${n}`;
        const clash = await prisma.product.findFirst({ where: { slug: candidate, NOT: ignoreId ? { id: ignoreId } : undefined } });
        if (!clash) return candidate;
    }
    throw new StoreError('Could not create a unique web address for this product');
}

const adminInclude = {
    category: true,
    colours: { orderBy: { position: 'asc' }, include: { images: { orderBy: { position: 'asc' } }, variants: true } },
} satisfies Prisma.ProductInclude;

function toAdminProduct(p: Prisma.ProductGetPayload<{ include: typeof adminInclude }>) {
    return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        description: p.description,
        price: p.price,
        categoryId: p.categoryId,
        sizePrices: (p.sizePrices ?? null) as Record<string, number> | null,
        category: { name: p.category.name, audience: p.category.audience },
        active: p.active,
        updatedAt: p.updatedAt.toISOString(),
        colours: p.colours.map((c) => ({
            id: c.id,
            name: c.name,
            hex: c.hex,
            images: c.images.map((i) => i.url),
            stock: Object.fromEntries(c.variants.map((v) => [v.size, v.stock])),
        })),
    };
}

export async function listCategories() {
    const rows = await prisma.category.findMany({ orderBy: { position: 'asc' } });
    return rows.map((c) => ({ id: c.id, name: c.name, audience: c.audience, sizes: sizesFor(c.audience, c.slug), pricedBySize: pricedBySize(c.audience, c.slug) }));
}

export async function listAdminProducts() {
    const rows = await prisma.product.findMany({ orderBy: [{ position: 'asc' }, { createdAt: 'desc' }], include: adminInclude });
    return rows.map(toAdminProduct);
}

export async function getAdminProduct(id: string) {
    const row = await prisma.product.findUnique({ where: { id }, include: adminInclude });
    if (!row) throw new StoreError('Product not found', 404);
    return toAdminProduct(row);
}

// Saves the product and makes its colours, photos and size stock match the form exactly
async function saveColours(tx: Prisma.TransactionClient, productId: string, slug: string, sizes: string[], input: ProductInput) {
    const existing = await tx.productColour.findMany({ where: { productId }, select: { id: true } });
    const keepIds = new Set(input.colours.map((c) => c.id).filter(Boolean));
    const removed = existing.filter((c) => !keepIds.has(c.id)).map((c) => c.id);
    if (removed.length) await tx.productColour.deleteMany({ where: { id: { in: removed } } });

    for (let position = 0; position < input.colours.length; position++) {
        const c = input.colours[position];
        const owned = c.id && existing.some((e) => e.id === c.id);
        const colour = owned
            ? await tx.productColour.update({ where: { id: c.id }, data: { name: c.name, hex: c.hex, position } })
            : await tx.productColour.create({ data: { productId, name: c.name, hex: c.hex, position } });

        await tx.productImage.deleteMany({ where: { colourId: colour.id } });
        if (c.images.length) {
            await tx.productImage.createMany({
                data: c.images.map((url, i) => ({ colourId: colour.id, url, alt: `${input.name} in ${c.name}`, position: i })),
            });
        }

        // sizes that no longer apply (e.g. the category changed) are removed
        await tx.productVariant.deleteMany({ where: { colourId: colour.id, size: { notIn: sizes } } });
        for (const size of sizes) {
            const stock = Math.max(0, Math.floor(c.stock[size] ?? 0));
            const sku = `${slug}-${slugify(c.name)}-${slugify(size)}`.toUpperCase();
            await tx.productVariant.upsert({
                where: { colourId_size: { colourId: colour.id, size } },
                update: { stock, sku },
                create: { productId, colourId: colour.id, size, stock, sku },
            });
        }
    }
}

// Bonnets: a price for every size, and the product's price is the lowest (used for "From" and sorting).
// Everything else: one price and no size prices.
function pricing(category: { audience: string; slug: string }, input: ProductInput) {
    if (!pricedBySize(category.audience, category.slug)) return { price: input.price, sizePrices: Prisma.DbNull };
    const sizes = sizesFor(category.audience, category.slug);
    const map: Record<string, number> = {};
    for (const size of sizes) {
        const value = input.sizePrices?.[size];
        if (!value) throw new StoreError(`Add a price for size ${size}`);
        map[size] = value;
    }
    return { price: Math.min(...Object.values(map)), sizePrices: map };
}

export async function createProduct(input: ProductInput) {
    const category = await prisma.category.findUnique({ where: { id: input.categoryId } });
    if (!category) throw new StoreError('Choose a category');
    const slug = await uniqueSlug(input.slug || input.name);
    const id = await prisma.$transaction(async (tx) => {
        const product = await tx.product.create({
            data: { name: input.name, slug, description: input.description, ...pricing(category, input), categoryId: category.id, active: input.active },
        });
        await saveColours(tx, product.id, slug, sizesFor(category.audience, category.slug), input);
        return product.id;
    });
    return getAdminProduct(id);
}

export async function updateProduct(id: string, input: ProductInput) {
    const category = await prisma.category.findUnique({ where: { id: input.categoryId } });
    if (!category) throw new StoreError('Choose a category');
    if (!(await prisma.product.findUnique({ where: { id } }))) throw new StoreError('Product not found', 404);
    const slug = await uniqueSlug(input.slug || input.name, id);
    await prisma.$transaction(async (tx) => {
        await tx.product.update({
            where: { id },
            data: { name: input.name, slug, description: input.description, ...pricing(category, input), categoryId: category.id, active: input.active },
        });
        await saveColours(tx, id, slug, sizesFor(category.audience, category.slug), input);
    });
    return getAdminProduct(id);
}

// Past orders keep their own copy of the product details, so deleting is safe for order history
export async function deleteProduct(id: string) {
    await prisma.product.delete({ where: { id } }).catch(() => {
        throw new StoreError('Product not found', 404);
    });
}
