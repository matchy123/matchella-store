'use client';

import { useState, useEffect } from "react";
import Link from "next/link";
import { getAllProducts } from "@/services/product";
import ProductCard from "@/components/ui/ProductCard";
import SectionHeading from "@/components/home/SectionHeading";
import ProductHomePageSkeleton from "../ui/skelentons/ProductCardHomePageSkeleton";


export default function ProductSet1({ header, subheader }: { header: string, subheader: string }) {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);


    useEffect(() => {
        fetchProducts();
    }, []);


    async function fetchProducts() {
        setLoading(true);
        setError(null);
        try {
            const res = await getAllProducts(1);
            setProducts(res.products.splice(0, 4));
        } catch (err: any) {
            setError(err.message || "Failed to fetch products");
        } finally {
            setLoading(false);
        }
    };


    if (loading) return <ProductHomePageSkeleton />;
    if (error) return <div>Error: {error}</div>;

    return (
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <SectionHeading eyebrow={subheader} title={header} />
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
    )
}
