import { NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import { adminRoute } from '@/server/admin-route';
import { deleteProduct, getAdminProduct, parseProduct, updateProduct } from '@/server/admin-products';

export const dynamic = 'force-dynamic';
type Ctx = { params: { id: string } };

// GET /api/admin/products/:id
export const GET = adminRoute(async (_req: NextRequest, { params }: Ctx) => ({ product: await getAdminProduct(params.id) }));

// PUT /api/admin/products/:id  (product form)
export const PUT = adminRoute(async (req: NextRequest, { params }: Ctx) => {
    const product = await updateProduct(params.id, parseProduct(await req.json()));
    revalidatePath('/'); // the home page shows products too
    return { product };
});

// DELETE /api/admin/products/:id
export const DELETE = adminRoute(async (_req: NextRequest, { params }: Ctx) => {
    await deleteProduct(params.id);
    revalidatePath('/');
    return { ok: true };
});
