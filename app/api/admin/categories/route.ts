import { adminRoute } from '@/server/admin-route';
import { listCategories } from '@/server/admin-products';

export const dynamic = 'force-dynamic';

// GET /api/admin/categories  → categories with their size lists
export const GET = adminRoute(async () => ({ categories: await listCategories() }));
