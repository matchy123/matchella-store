import { NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import { adminRoute } from '@/server/admin-route';
import { createProduct, listAdminProducts, parseProduct } from '@/server/admin-products';

export const dynamic = 'force-dynamic';

// GET /api/admin/products
export const GET = adminRoute(async () => ({ products: await listAdminProducts() }));

// POST /api/admin/products  (product form)
export const POST = adminRoute(async (req: NextRequest) => {
    const product = await createProduct(parseProduct(await req.json()));
    revalidatePath('/'); // the home page shows products too
    return { product };
});
