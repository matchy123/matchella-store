import { NextRequest } from 'next/server';
import { adminRoute } from '@/server/admin-route';
import { recentTestPayments, startTestPayment } from '@/server/payments';
import { callbackOrigin, callbackReachable, mpesaMode } from '@/server/mpesa';

export const dynamic = 'force-dynamic';

// GET /api/admin/payments/test  → live or simulated, where Safaricom sends results, and the latest tests
export const GET = adminRoute(async () => ({
    mode: mpesaMode(),
    callbackOrigin: callbackOrigin(),
    callbackReachable: callbackReachable(),
    recent: await recentTestPayments(),
}));

// POST /api/admin/payments/test  { phone, amount }  → sends a small real (or simulated) payment prompt
export const POST = adminRoute(async (req: NextRequest) => {
    const { phone, amount } = await req.json();
    return startTestPayment(phone, amount);
});
