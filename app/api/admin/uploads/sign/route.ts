import { adminRoute } from '@/server/admin-route';
import { cloudinaryConfigured, signCloudinaryUpload } from '@/server/uploads';

export const dynamic = 'force-dynamic';

// POST /api/admin/uploads/sign  → how the browser should upload a photo (Cloudinary, or local in development)
export const POST = adminRoute(async () => (cloudinaryConfigured() ? signCloudinaryUpload() : { mode: 'local' as const }));
