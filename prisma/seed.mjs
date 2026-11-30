// Makes sure the shop's categories exist (prisma/seed-data.json).
// Run with:  npm run db:seed   (safe to re-run; it never deletes or changes products, bags or orders)
import { readFileSync } from 'node:fs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const data = JSON.parse(readFileSync(new URL('./seed-data.json', import.meta.url), 'utf8'));

async function main() {
    for (const c of data.categories) {
        await prisma.category.upsert({
            where: { audience_slug: { audience: c.audience, slug: c.slug } },
            create: c,
            update: { name: c.name, position: c.position },
        });
    }
    console.log(`Categories ready: ${data.categories.map((c) => c.name).join(', ')}`);
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(() => prisma.$disconnect());
