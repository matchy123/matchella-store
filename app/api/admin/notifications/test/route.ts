import { adminRoute } from '@/server/admin-route';
import { sendTestShopAlert } from '@/server/notifications';

export const dynamic = 'force-dynamic';

// POST /api/admin/notifications/test  → emails a sample "new order" alert to ORDER_ALERT_EMAIL
export const POST = adminRoute(async () => sendTestShopAlert());
