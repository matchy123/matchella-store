/** @type {import('next').NextConfig} */
const nextConfig = {
    // Lets a preview build run beside `npm run dev` without sharing the .next folder
    distDir: process.env.NEXT_DIST_DIR || '.next',
    reactStrictMode: false, // Disable React Strict Mode in development
    images: {
        remotePatterns: [
            {
                protocol: 'https',
                hostname: 'sfycdn.speedsize.com'
            },
            {
                protocol: 'https',
                hostname: 'cdn.shopify.com'
            },
            {
                protocol: 'https',
                hostname: 'res.cloudinary.com'
            }
        ],
    },
};

export default nextConfig;