// Loads the SAMPLE catalogue (prisma/seed-data.json) into the database.
// Run with:  npm run db:seed   (safe to re-run: it replaces the sample catalogue)
import { readFileSync } from 'node:fs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const data = JSON.parse(readFileSync(new URL('./seed-data.json', import.meta.url), 'utf8'));
const SIZES = JSON.parse(readFileSync(new URL('../lib/sizes.json', import.meta.url), 'utf8'));

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

async function main() {
    // Start from a clean catalogue (bags, wishlists and order history are left alone)
    await prisma.cartItem.deleteMany();
    await prisma.wishlistItem.deleteMany();
    await prisma.product.deleteMany();
    await prisma.category.deleteMany();

    const categories = {};
    for (const c of data.categories) {
        const row = await prisma.category.create({ data: c });
        categories[`${c.audience}:${c.slug}`] = row.id;
    }

    for (const [index, p] of data.products.entries()) {
        const sizes = SIZES[p.audience];
        await prisma.product.create({
            data: {
                name: p.name,
                slug: p.slug,
                description: p.description,
                price: p.price,
                position: index,
                categoryId: categories[`${p.audience}:${p.category}`],
                colours: {
                    create: p.colours.map((c, ci) => ({
                        name: c.name,
                        hex: c.hex,
                        position: ci,
                        images: {
                            create: [1, 2].map((n) => ({
                                url: `/images/products/${p.slug}-${slugify(c.name)}-${n}.svg`,
                                alt: `${p.name} in ${c.name}`,
                                position: n - 1,
                            })),
                        },
                    })),
                },
            },
        });

        // one variant per colour × size, with its stock
        const product = await prisma.product.findUniqueOrThrow({ where: { slug: p.slug }, include: { colours: true } });
        for (const colour of product.colours) {
            const stock = p.colours.find((c) => c.name === colour.name).stock;
            await prisma.productVariant.createMany({
                data: sizes.map((size, si) => ({
                    productId: product.id,
                    colourId: colour.id,
                    size,
                    stock: stock[si] ?? 0,
                    sku: `${p.slug}-${slugify(colour.name)}-${size}`.toUpperCase(),
                })),
            });
        }
    }

    const counts = await Promise.all([prisma.product.count(), prisma.productColour.count(), prisma.productVariant.count()]);
    console.log(`Seeded ${counts[0]} products, ${counts[1]} colours, ${counts[2]} size variants`);
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(() => prisma.$disconnect());
