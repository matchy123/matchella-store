import Link from 'next/link';
import ProductCard from '@/components/ui/ProductCard';
import SectionHeading from './SectionHeading';

type Props = {
    eyebrow: string;
    title: string;
    accent?: string;
    products: Product[];
};

// A row of products on the home page; hidden while it has none
export default function ProductRow({ eyebrow, title, accent, products }: Props) {
    if (products.length === 0) return null;
    return (
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <SectionHeading eyebrow={eyebrow} title={title} accent={accent} />
                <Link href="/products" className="btn btn-outline btn-sm">
                    View all
                </Link>
            </div>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-4 lg:gap-x-5">
                {products.map((product) => (
                    <ProductCard key={product._id} product={product} />
                ))}
            </ul>
        </section>
    );
}
