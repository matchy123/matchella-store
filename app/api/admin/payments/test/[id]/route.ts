import { NextRequest } from 'next/server';
import { adminRoute } from '@/server/admin-route';
import { testPaymentStatus } from '@/server/payments';

export const dynamic = 'force-dynamic';

// GET /api/admin/payments/test/:id
export const GET = adminRoute(async (_req: NextRequest, { params }: { params: { id: string } }) => testPaymentStatus(params.id));
