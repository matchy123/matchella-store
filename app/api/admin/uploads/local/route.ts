import { NextRequest } from 'next/server';
import { adminRoute } from '@/server/admin-route';
import { saveLocalUpload } from '@/server/uploads';
import { StoreError } from '@/server/errors';

// POST /api/admin/uploads/local  (development only, when Cloudinary isn't set up)
export const POST = adminRoute(async (req: NextRequest) => {
    const file = (await req.formData()).get('file');
    if (!(file instanceof File)) throw new StoreError('No photo received');
    return saveLocalUpload(file);
});
