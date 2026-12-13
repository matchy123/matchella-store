import type { Metadata } from 'next';

const TITLES: Record<string, { title: string; description: string }> = {
    women: { title: "Women's Cotton Pajamas in Kenya", description: 'Shop soft cotton pajama sets for women in Kenya, sizes M–XXL. Breathable, made to last and delivered in Nairobi and countrywide. Pay with M-Pesa.' },
    kids: { title: "Kids' Cotton Pajamas in Kenya", description: 'Shop soft cotton pajama sets for kids in Kenya, including mini-me sets to match mum. Delivered in Nairobi and countrywide. Pay with M-Pesa.' },
    accessories: { title: 'Bonnets & Scrunchies in Kenya', description: 'Shop bonnets in medium and large, and scrunchies, to go with your pajamas. Delivered in Nairobi and countrywide. Pay with M-Pesa.' },
};

export function generateMetadata({ params }: { params: { Gender: string } }): Metadata {
    const meta = TITLES[params.Gender];
    return meta ? { ...meta, alternates: { canonical: `/products/collections/${params.Gender}` } } : { title: 'Shop pajamas' };
}

export default function CollectionLayout({ children }: { children: React.ReactNode }) {
    return children;
}
