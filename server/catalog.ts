import 'server-only';
import { cache } from 'react';
// Reading products from the database, in the shape the storefront expects.
import { isAdmin } from './admin-auth';
import type { Prisma, Audience, HomeRow } from '@prisma/client';
import { prisma } from '@/server/db';
import { sortSizes } from '@/lib/sizes';
import { releaseExpiredHolds } from './orders';

export const PAGE_SIZE = 12;

export const productInclude = {
    category: true,
    colours: {
        orderBy: { position: 'asc' },
        include: { images: { orderBy: { position: 'asc' } }, variants: true },
    },
} satisfies Prisma.ProductInclude;

export type ProductRecord = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

export function toProductDTO(p: ProductRecord): Product {
    const variants = p.colours.flatMap((c) => c.variants.map((v) => ({ color: c.name, size: v.size, stock: v.stock })));
    return {
        _id: p.id,
        name: p.name,
        slug: p.slug,
        price: p.price,
        ...(p.sizePrices ? { sizePrices: p.sizePrices as Record<string, number> } : {}),
        description: p.description,
        quantity: variants.reduce((sum, v) => sum + v.stock, 0),
        colors: p.colours.map((c) => c.name),
        sizes: sortSizes(Array.from(new Set(variants.map((v) => v.size)))),
        category: p.category.slug,
        gender: { gender: p.category.audience.toLowerCase() },
        images: p.colours.flatMap((c) => c.images.map((i) => i.url)),
        variants,
        colorImages: Object.fromEntries(p.colours.map((c) => [c.name, c.images.map((i) => i.url)])),
        swatches: Object.fromEntries(p.colours.map((c) => [c.name, c.hex])),
    };
}

type Query = {
    audience?: string; // "women" | "kids" | "accessories"
    category?: string; // category slug, or "all"
    search?: string;
    colors?: string | null; // comma separated
    sizes?: string | null; // comma separated
    sortPrice?: string | null; // "asc" | "desc"
    page?: number;
};

export async function queryProducts({ audience, category, search, colors, sizes, sortPrice, page = 1 }: Query) {
    await releaseExpiredHolds(); // so stock shown is up to date
    const and: Prisma.ProductWhereInput[] = [{ active: true }];

    const aud = audience?.toUpperCase();
    if (aud === 'WOMEN' || aud === 'KIDS' || aud === 'ACCESSORIES') and.push({ category: { audience: aud as Audience } });
    if (category && category !== 'all') and.push({ category: { slug: category } });

    const term = search?.trim();
    if (term) {
        const or: Prisma.ProductWhereInput[] = [
            { name: { contains: term, mode: 'insensitive' } },
            { description: { contains: term, mode: 'insensitive' } },
            { colours: { some: { name: { contains: term, mode: 'insensitive' } } } },
        ];
        if (/kid|child/i.test(term)) or.push({ category: { audience: 'KIDS' } });
        if (/women|woman|ladies|mum/i.test(term)) or.push({ category: { audience: 'WOMEN' } });
        if (/accessor|hair/i.test(term)) or.push({ category: { audience: 'ACCESSORIES' } });
        if (/bonnet/i.test(term)) or.push({ category: { slug: 'bonnets' } });
        if (/scrunch/i.test(term)) or.push({ category: { slug: 'scrunchies' } });
        and.push({ OR: or });
    }

    const colorList = colors?.split(',').filter(Boolean);
    if (colorList?.length) and.push({ colours: { some: { name: { in: colorList } } } });

    // only show products that have the size in stock
    const sizeList = sizes?.split(',').filter(Boolean);
    if (sizeList?.length) and.push({ variants: { some: { size: { in: sizeList }, stock: { gt: 0 } } } });

    const where: Prisma.ProductWhereInput = { AND: and };
    const orderBy: Prisma.ProductOrderByWithRelationInput[] =
        sortPrice === 'asc' ? [{ price: 'asc' }] : sortPrice === 'desc' ? [{ price: 'desc' }] : [{ position: 'asc' }, { createdAt: 'desc' }];

    const current = Math.max(1, page || 1);
    const [rows, total] = await Promise.all([
        prisma.product.findMany({ where, orderBy, include: productInclude, skip: (current - 1) * PAGE_SIZE, take: PAGE_SIZE }),
        prisma.product.count({ where }),
    ]);

    return {
        products: rows.map(toProductDTO),
        currentPage: current,
        totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
        totalProducts: total,
    };
}

// cache(): the layout (title, structured data) and the page share one database read per request
export const findProductBySlug = cache(async function findProductBySlug(slug: string) {
    await releaseExpiredHolds();
    // hidden products open only for a signed-in admin (e.g. the KES 1 test product)
    const row = await prisma.product.findFirst({ where: { slug, ...(isAdmin() ? {} : { active: true }) }, include: productInclude });
    return row ? toProductDTO(row) : null;
});

export async function listActiveProductSlugs() {
    return prisma.product.findMany({ where: { active: true }, select: { slug: true, updatedAt: true } });
}

export const HOME_ROW_SIZE = 4;

/** The two home page rows. "New in" is topped up with the newest designs; "Best sellers" only has what the owner picked. */
export async function homeRows() {
    const [picks, newest] = await Promise.all([
        prisma.homePick.findMany({
            where: { product: { active: true } },
            orderBy: { position: 'asc' },
            include: { product: { include: productInclude } },
        }),
        prisma.product.findMany({ where: { active: true }, orderBy: { createdAt: 'desc' }, take: HOME_ROW_SIZE * 2, include: productInclude }),
    ]);
    const picked = (row: HomeRow) => picks.filter((p) => p.row === row).map((p) => p.product);
    const newIn = picked('NEW_IN');
    const rest = newest.filter((n) => !newIn.some((p) => p.id === n.id));
    return {
        newIn: [...newIn, ...rest].slice(0, HOME_ROW_SIZE).map(toProductDTO),
        bestSellers: picked('BEST_SELLERS').slice(0, HOME_ROW_SIZE).map(toProductDTO),
    };
}

/** A product photo for each category card on the home page: the owner's choice, or an automatic one (undefined if there is none yet). */
export async function categoryPhotos() {
    const chosen = await prisma.categoryCardPhoto.findMany();
    const rows = await prisma.product.findMany({
        where: { active: true },
        orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
        select: {
            category: { select: { audience: true } },
            colours: { orderBy: { position: 'asc' }, select: { images: { orderBy: { position: 'asc' }, select: { url: true } } } },
        },
    });
    const photos = rows.map((r) => ({ audience: r.category.audience, urls: r.colours.flatMap((c) => c.images.map((i) => i.url)) })).filter((r) => r.urls.length);
    // a chosen photo only counts while a visible product still uses it
    const visible = new Set(photos.flatMap((p) => p.urls));
    const choice = (card: string) => chosen.find((c) => c.card === card && visible.has(c.url))?.url;
    const women = choice('women') ?? photos.find((p) => p.audience === 'WOMEN')?.urls[0];
    const kids = choice('kids') ?? photos.find((p) => p.audience === 'KIDS')?.urls[0];
    // "Shop all" uses a different photo from the other two where possible
    const used = [women, kids];
    const all = choice('all') ?? photos.flatMap((p) => p.urls).find((u) => !used.includes(u)) ?? photos[0]?.urls[0];
    return { women, kids, all };
}
