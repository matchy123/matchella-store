'use client';

import { useState } from 'react';
import Image, { type ImageLoaderProps, type ImageProps } from 'next/image';

const MARK = '/image/upload/';

// Cloudinary resizes and compresses the photo (WebP/AVIF where supported) and serves it from its own CDN
function cloudinaryLoader({ src, width }: ImageLoaderProps) {
    return src.replace(MARK, `${MARK}f_auto,q_auto,c_limit,w_${width}/`);
}

// A tiny, blurred copy of the photo (well under 1 KB) that shows while the sharp photo downloads
function blurPreview(src: string) {
    return src.replace(MARK, `${MARK}f_auto,q_30,w_24,e_blur:200/`);
}

/** next/image for product photos. Anything not on Cloudinary uses the normal Next.js optimiser. */
export default function ProductImage(props: ImageProps) {
    const [loadedSrc, setLoadedSrc] = useState<unknown>(null);
    const onCloudinary = typeof props.src === 'string' && props.src.startsWith('https://res.cloudinary.com/') && props.src.includes(MARK);
    // the preview sits behind the photo until it has loaded (then it's removed, so see-through PNGs stay clean)
    const showPreview = onCloudinary && loadedSrc !== props.src;
    return (
        <Image
            {...props}
            alt={props.alt}
            loader={onCloudinary ? cloudinaryLoader : undefined}
            style={
                showPreview
                    ? { backgroundImage: `url("${blurPreview(props.src as string)}")`, backgroundSize: 'cover', backgroundPosition: 'center', ...props.style }
                    : props.style
            }
            onLoad={(e) => {
                setLoadedSrc(props.src);
                props.onLoad?.(e);
            }}
        />
    );
}
