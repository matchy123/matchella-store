import 'server-only';
// Admin "Arrange shop": the order of designs in the shop, the home page rows and the category card photos.
import { z } from 'zod';
import type { HomeRow } from '@prisma/client';
import { prisma } from './db';
import { StoreError } from './errors';
import { HOME_ROW_SIZE } from './catalog';

const ids = z.array(z.string().min(1)).max(1000);
const row = ids.max(HOME_ROW_SIZE, `Choose up to ${HOME_ROW_SIZE} designs per row`);
const photo = z.string().min(1).max(1000).nullable(); // null = choose automatically

const schema = z.object({
    order: ids,
    newIn: row,
    bestSellers: row,
    cards: z.object({ women: photo, kids: photo, all: photo }),
});
export type ArrangeInput = z.infer<typeof schema>;

export function parseArrange(body: unknown): ArrangeInput {
    const result = schema.safeParse(body);
    if (!result.success) throw new StoreError(result.error.issues[0]?.message ?? 'Please check your choices');
    for (const list of [result.data.order, result.data.newIn, result.data.bestSellers]) {
        if (new Set(list).size !== list.length) throw new StoreError('A design can only be placed once in each list');
    }
    return result.data;
}

export async function getArrangement() {
    const [products, picks, cards] = await Promise.all([
        prisma.product.findMany({
            orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
            select: {
                id: true,
                name: true,
                price: true,
                active: true,
                createdAt: true,
                category: { select: { audience: true } },
                colours: {
                    orderBy: { position: 'asc' },
                    select: { images: { orderBy: { position: 'asc' }, select: { url: true } }, variants: { select: { stock: true } } },
                },
            },
        }),
        prisma.homePick.findMany({ orderBy: { position: 'asc' } }),
        prisma.categoryCardPhoto.findMany(),
    ]);
    const rowIds = (r: HomeRow) => picks.filter((p) => p.row === r).map((p) => p.productId);
    const card = (key: string) => cards.find((c) => c.card === key)?.url ?? null;
    return {
        products: products.map((p) => ({
            id: p.id,
            name: p.name,
            price: p.price,
            active: p.active,
            createdAt: p.createdAt.toISOString(),
            audience: p.category.audience,
            images: p.colours.flatMap((c) => c.images.map((i) => i.url)),
            soldOut: p.colours.every((c) => c.variants.every((v) => v.stock === 0)),
        })),
        newIn: rowIds('NEW_IN'),
        bestSellers: rowIds('BEST_SELLERS'),
        cards: { women: card('women'), kids: card('kids'), all: card('all') },
    };
}

export async function saveArrangement(input: ArrangeInput) {
    await prisma.$transaction(async (tx) => {
        // one statement for the whole order; leaves updatedAt alone because the product itself didn't change
        await tx.$executeRaw`
            UPDATE "Product" AS p SET position = o.n::int
            FROM unnest(${input.order}::text[]) WITH ORDINALITY AS o(id, n)
            WHERE p.id = o.id`;

        // a design deleted in another tab is skipped rather than failing the save
        const wanted = Array.from(new Set([...input.newIn, ...input.bestSellers]));
        const existing = new Set((await tx.product.findMany({ where: { id: { in: wanted } }, select: { id: true } })).map((p) => p.id));
        const rows = (r: HomeRow, list: string[]) =>
            list.filter((id) => existing.has(id)).map((productId, position) => ({ row: r, productId, position }));
        await tx.homePick.deleteMany();
        await tx.homePick.createMany({ data: [...rows('NEW_IN', input.newIn), ...rows('BEST_SELLERS', input.bestSellers)] });

        // only photos that belong to a product can be used
        const chosen = Object.entries(input.cards).flatMap(([card, url]) => (url ? [{ card, url }] : []));
        const known = new Set(
            (await tx.productImage.findMany({ where: { url: { in: chosen.map((c) => c.url) } }, select: { url: true } })).map((i) => i.url)
        );
        await tx.categoryCardPhoto.deleteMany();
        await tx.categoryCardPhoto.createMany({ data: chosen.filter((c) => known.has(c.url)) });
    });
}
