'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getAllProducts } from '@/services/product';
import ProductCard from '@/components/ui/ProductCard';
import ProductHomePageSkeleton from '@/components/ui/skelentons/ProductCardHomePageSkeleton';
import SectionHeading from './SectionHeading';

type Props = {
    eyebrow: string;
    title: string;
    accent?: string;
    start?: number; // which products from page 1 to show
    count?: number;
};

export default function ProductRow({ eyebrow, title, accent, start = 0, count = 4 }: Props) {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        getAllProducts(1)
            .then((res) => setProducts(res.products.slice(start, start + count)))
            .catch((err) => setError(err?.message || 'Could not load products'))
            .finally(() => setLoading(false));
    }, [start, count]);

    return (
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <SectionHeading eyebrow={eyebrow} title={title} accent={accent} />
                <Link href="/products" className="btn btn-outline btn-sm">
                    View all
                </Link>
            </div>
            {loading ? (
                <ProductHomePageSkeleton />
            ) : error ? (
                <p className="text-sm text-espresso-600">{error}</p>
            ) : (
                <ul className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-4 lg:gap-x-5">
                    {products.map((product) => (
                        <ProductCard key={product._id} product={product} />
                    ))}
                </ul>
            )}
        </section>
    );
}
