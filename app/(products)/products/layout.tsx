import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: { default: 'Shop All Pajamas', template: '%s | Matchella' },
    description: 'Shop soft, high-quality cotton pajama sets for women and kids. Delivered across Kenya.',
};

export default function ProductsLayout({ children }: { children: React.ReactNode }) {
    return children;
}
