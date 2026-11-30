import 'server-only';
// Product photo uploads. With Cloudinary keys set, the browser uploads straight to Cloudinary
// using a signature from us. Without keys (development only), photos are saved to public/uploads.
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { StoreError } from './errors';

const FOLDER = 'matchella/products';

export function cloudinaryConfigured() {
    return Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
}

// Signature for a direct browser upload (see Cloudinary "signed uploads")
export function signCloudinaryUpload() {
    if (!cloudinaryConfigured()) throw new StoreError('Cloudinary is not set up', 503);
    const timestamp = Math.floor(Date.now() / 1000);
    const params = `folder=${FOLDER}&timestamp=${timestamp}`;
    const signature = createHash('sha1').update(params + process.env.CLOUDINARY_API_SECRET).digest('hex');
    return {
        mode: 'cloudinary' as const,
        uploadUrl: `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload`,
        apiKey: process.env.CLOUDINARY_API_KEY!,
        timestamp,
        folder: FOLDER,
        signature,
    };
}

const ALLOWED = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as const;
const MAX_BYTES = 8 * 1024 * 1024;

// Development fallback: store the file in public/uploads and return its URL
export async function saveLocalUpload(file: File) {
    if (process.env.NODE_ENV === 'production') throw new StoreError('Local uploads are only for development', 503);
    const ext = ALLOWED[file.type as keyof typeof ALLOWED];
    if (!ext) throw new StoreError('Please upload a JPG, PNG or WebP photo');
    if (file.size > MAX_BYTES) throw new StoreError('Photos must be under 8 MB');
    const dir = path.join(process.cwd(), 'public', 'uploads');
    await mkdir(dir, { recursive: true });
    const name = `${randomUUID()}.${ext}`;
    await writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
    return { url: `/uploads/${name}` };
}
