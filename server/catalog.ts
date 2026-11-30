import 'server-only';
// Reading products from the database, in the shape the storefront expects.
import type { Prisma, Audience } from '@prisma/client';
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
    audience?: string; // "women" | "kids"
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
    if (aud === 'WOMEN' || aud === 'KIDS') and.push({ category: { audience: aud as Audience } });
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

export async function findProductBySlug(slug: string) {
    await releaseExpiredHolds();
    const row = await prisma.product.findFirst({ where: { slug, active: true }, include: productInclude });
    return row ? toProductDTO(row) : null;
}

export async function listActiveProductSlugs() {
    return prisma.product.findMany({ where: { active: true }, select: { slug: true, updatedAt: true } });
}
