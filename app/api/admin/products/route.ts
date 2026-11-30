import { NextRequest } from 'next/server';
import { adminRoute } from '@/server/admin-route';
import { createProduct, listAdminProducts, parseProduct } from '@/server/admin-products';

export const dynamic = 'force-dynamic';

// GET /api/admin/products
export const GET = adminRoute(async () => ({ products: await listAdminProducts() }));

// POST /api/admin/products  (product form)
export const POST = adminRoute(async (req: NextRequest) => ({ product: await createProduct(parseProduct(await req.json())) }));
