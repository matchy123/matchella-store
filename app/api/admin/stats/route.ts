import { adminRoute } from '@/server/admin-route';
import { adminStats } from '@/server/admin-orders';

export const dynamic = 'force-dynamic';

// GET /api/admin/stats
export const GET = adminRoute(async () => adminStats());
