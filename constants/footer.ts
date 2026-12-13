import { siteConfig } from '@/lib/site';
import { isRealLink } from '@/lib/features';

type FooterLink = { href: string; label: string; external?: boolean };

export const FooterSections: { title: string; links: FooterLink[] }[] = [
    {
        title: 'Shop',
        links: [
            { href: '/products/collections/women', label: 'Women' },
            { href: '/products/collections/kids', label: 'Kids' },
            { href: '/products/collections/accessories', label: 'Accessories' },
            { href: '/products', label: 'Shop All' },
        ],
    },
    {
        title: 'Help',
        links: [
            { href: '/delivery', label: 'Delivery & Fees' },
            { href: '/exchanges', label: 'Exchanges & Returns' },
            { href: '/size-guide', label: 'Size Guide' },
            { href: '/faq', label: 'FAQ' },
        ],
    },
    {
        title: 'About',
        links: [
            { href: '/about', label: 'Our Story' },
            { href: '/contact', label: 'Contact Us' },
            { href: '/terms', label: 'Terms of Service' },
            { href: '/privacy', label: 'Privacy Policy' },
        ],
    },
    {
        title: 'Follow',
        links: [
            { href: siteConfig.social.tiktok, label: 'TikTok', external: true },
            { href: siteConfig.social.instagram, label: 'Instagram', external: true },
            { href: `https://wa.me/${siteConfig.whatsappNumber}`, label: 'WhatsApp', external: true },
        ].filter((l) => isRealLink(l.href)),
    },
];
