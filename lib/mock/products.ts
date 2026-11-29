// TEMPORARY sample catalogue used until the database is set up (build step 2).
// The /api/products route handlers read from here.
import raw from './products.json';

type RawProduct = (typeof raw)[number];

export const products: Product[] = raw.map((p: RawProduct, index: number) => ({
    _id: `sample-${index + 1}`,
    name: p.name,
    slug: p.slug,
    price: p.price,
    quantity: p.quantity,
    colors: p.colors,
    sizes: p.sizes,
    description: p.description,
    category: p.category,
    gender: { gender: p.gender },
    images: [`/images/products/${p.slug}-1.svg`, `/images/products/${p.slug}-2.svg`],
}));

const PAGE_SIZE = 12;

type Query = {
    gender?: string;
    category?: string;
    search?: string;
    color?: string | null;
    size?: string | null;
    sortPrice?: string | null;
    page?: number;
};

export function queryProducts({ gender, category, search, color, size, sortPrice, page = 1 }: Query) {
    let list = products;

    if (gender) list = list.filter((p) => p.gender.gender === gender.toLowerCase());
    if (category && category !== 'all') list = list.filter((p) => p.category === category.toLowerCase());
    if (search) {
        const q = search.toLowerCase();
        list = list.filter((p) => `${p.name} ${p.category} ${p.gender.gender}`.toLowerCase().includes(q));
    }
    if (color) {
        const wanted = color.split(',');
        list = list.filter((p) => p.colors.some((c) => wanted.includes(c)));
    }
    if (size) {
        const wanted = size.split(',');
        list = list.filter((p) => p.sizes.some((s) => wanted.includes(s)));
    }
    if (sortPrice === 'asc') list = [...list].sort((a, b) => a.price - b.price);
    if (sortPrice === 'desc') list = [...list].sort((a, b) => b.price - a.price);

    const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    const start = (Math.max(1, page) - 1) * PAGE_SIZE;

    return {
        products: list.slice(start, start + PAGE_SIZE),
        currentPage: page,
        totalPages,
        totalProducts: list.length,
    };
}

export function findProductBySlug(slug: string) {
    return products.find((p) => p.slug === slug);
}
