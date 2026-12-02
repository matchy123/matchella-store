import { NextRequest } from 'next/server';
import type { OrderStatus } from '@prisma/client';
import { adminRoute } from '@/server/admin-route';
import { getAdminOrder, setOrderStatus, updateDelivery } from '@/server/admin-orders';

export const dynamic = 'force-dynamic';
type Ctx = { params: { reference: string } };

// GET /api/admin/orders/:reference
export const GET = adminRoute(async (_req: NextRequest, { params }: Ctx) => ({ order: await getAdminOrder(params.reference) }));

// PATCH /api/admin/orders/:reference  { status } or { deliveryFee, deliveryPaid }
export const PATCH = adminRoute(async (req: NextRequest, { params }: Ctx) => {
    const body = await req.json();
    if (body.status) return { order: await setOrderStatus(params.reference, body.status as OrderStatus) };
    return { order: await updateDelivery(params.reference, body) };
});
