'use client';

import Image, { type ImageLoaderProps, type ImageProps } from 'next/image';

const MARK = '/image/upload/';

// Cloudinary resizes and compresses the photo (WebP/AVIF where supported) and serves it from its own CDN
function cloudinaryLoader({ src, width }: ImageLoaderProps) {
    return src.replace(MARK, `${MARK}f_auto,q_auto,c_limit,w_${width}/`);
}

/** next/image for product photos. Anything not on Cloudinary uses the normal Next.js optimiser. */
export default function ProductImage(props: ImageProps) {
    const onCloudinary = typeof props.src === 'string' && props.src.startsWith('https://res.cloudinary.com/') && props.src.includes(MARK);
    return <Image {...props} alt={props.alt} loader={onCloudinary ? cloudinaryLoader : undefined} />;
}
