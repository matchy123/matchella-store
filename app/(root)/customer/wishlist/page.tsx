'use client';

import { useState, useEffect } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import ProductCard from "@/components/ui/ProductCard";
import ProductGridSkeleton from "@/components/ui/skelentons/ProductGridSkeleton";
import ProductSet1 from "@/components/shared/ProductSet1";
import SectionHeading from "@/components/home/SectionHeading";
import AccountNav from "@/components/account/AccountNav";
import { getUsersSavedProducts } from "@/services/favoriteProduct";
import useWishlistStore from "@/store/favoriteProductStore";

function WishlistPage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    // keeps the grid in sync when a heart is tapped on this page
    const savedIds = useWishlistStore((s) => s.savedIds);
    const storeLoaded = useWishlistStore((s) => s.loaded);

    useEffect(() => {
        getUsersSavedProducts()
            .then((res) => setProducts(res.favoriteProducts?.savedItems ?? []))
            .catch((err) => setError(err?.response?.data?.message || "Failed to load your wishlist"))
            .finally(() => setLoading(false));
    }, []);

    const visible = storeLoaded ? products.filter((p) => savedIds.includes(p._id)) : products;

    return (
        <>
            <div className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 lg:px-10 lg:pt-14">
                <SectionHeading
                    as="h1"
                    eyebrow={!loading && visible.length ? `${visible.length} saved ${visible.length === 1 ? "set" : "sets"}` : "Saved for later"}
                    title="Your"
                    accent="wishlist."
                />
                <AccountNav />

                <div className="mt-10">
                    {loading ? (
                        <ProductGridSkeleton />
                    ) : error ? (
                        <p className="text-sm text-espresso-700">{error}</p>
                    ) : visible.length === 0 ? (
                        <div className="rounded-3xl bg-oat-100 px-6 py-20 text-center">
                            <Heart strokeWidth={1.25} className="mx-auto h-10 w-10 text-espresso-500" />
                            <h2 className="mt-5 font-display text-3xl text-espresso-900">Nothing saved yet</h2>
                            <p className="mt-2 text-sm text-espresso-600">Tap the heart on any pajama set to save it here.</p>
                            <Link href="/products" className="btn btn-butter mt-7">Shop pajamas</Link>
                        </div>
                    ) : (
                        <ul className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-5">
                            {visible.map((product) => (
                                <ProductCard key={product._id} product={product} />
                            ))}
                        </ul>
                    )}
                </div>
            </div>

            <ProductSet1 header="You might also like" subheader="More cotton favourites" />
        </>
    );
}

export default WishlistPage;
