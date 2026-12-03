import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: { default: 'Shop Pajamas in Kenya: Cotton Pajama Sets', template: '%s | Matchella' },
    description: 'Shop soft, high-quality cotton pajama sets for women and kids in Kenya. Delivered in Nairobi and countrywide. Pay with M-Pesa.',
    alternates: { canonical: '/products' },
};

export default function ProductsLayout({ children }: { children: React.ReactNode }) {
    return children;
}
