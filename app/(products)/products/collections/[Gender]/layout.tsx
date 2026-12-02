import type { Metadata } from 'next';

const TITLES: Record<string, { title: string; description: string }> = {
    women: { title: "Women's Cotton Pajamas", description: 'Long and short cotton pajama sets for women. Soft, breathable and delivered across Kenya.' },
    kids: { title: "Kids' Cotton Pajamas", description: "Soft cotton pajama sets for kids aged 2–9, including mini-me sets to match mum." },
};

export function generateMetadata({ params }: { params: { Gender: string } }): Metadata {
    return TITLES[params.Gender] ?? { title: 'Shop pajamas' };
}

export default function CollectionLayout({ children }: { children: React.ReactNode }) {
    return children;
}
