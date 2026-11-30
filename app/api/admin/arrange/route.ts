import { NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import { adminRoute } from '@/server/admin-route';
import { getArrangement, parseArrange, saveArrangement } from '@/server/arrange';

export const dynamic = 'force-dynamic';

// GET /api/admin/arrange
export const GET = adminRoute(getArrangement);

// PUT /api/admin/arrange  (Arrange shop page)
export const PUT = adminRoute(async (req: NextRequest) => {
    await saveArrangement(parseArrange(await req.json()));
    revalidatePath('/'); // show it on the home page straight away
    return await getArrangement();
});
