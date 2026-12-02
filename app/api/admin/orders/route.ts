import { NextRequest } from 'next/server';
import { adminRoute } from '@/server/admin-route';
import { listAdminOrders } from '@/server/admin-orders';

export const dynamic = 'force-dynamic';

// GET /api/admin/orders?status=PAID
export const GET = adminRoute(async (req: NextRequest) => ({ orders: await listAdminOrders(req.nextUrl.searchParams.get('status') ?? undefined) }));
