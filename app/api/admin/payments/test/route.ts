import { NextRequest } from 'next/server';
import { adminRoute } from '@/server/admin-route';
import { startTestPayment } from '@/server/payments';
import { mpesaMode } from '@/server/mpesa';

export const dynamic = 'force-dynamic';

// GET /api/admin/payments/test  → whether payments are live or simulated
export const GET = adminRoute(async () => ({ mode: mpesaMode() }));

// POST /api/admin/payments/test  { phone, amount }  → sends a small real (or simulated) payment prompt
export const POST = adminRoute(async (req: NextRequest) => {
    const { phone, amount } = await req.json();
    return startTestPayment(phone, amount);
});
