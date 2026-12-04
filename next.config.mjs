/** @type {import('next').NextConfig} */
const nextConfig = {
    // Lets a preview build run beside `npm run dev` without sharing the .next folder
    distDir: process.env.NEXT_DIST_DIR || '.next',
    reactStrictMode: false, // Disable React Strict Mode in development
    // One address for the whole site: www.matchella.co.ke -> matchella.co.ke
    // (sign-in cookies are tied to one host, and Google sees one site instead of two copies)
    async redirects() {
        return [{
            source: '/:path*',
            has: [{ type: 'host', value: 'www.matchella.co.ke' }],
            destination: 'https://matchella.co.ke/:path*',
            permanent: true,
        }];
    },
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