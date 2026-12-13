'use client';

import { priceLabel } from '@/lib/price';
import { useState } from "react";
import Link from "next/link";
import Image from '@/components/ui/ProductImage';
import { FaRegHeart, FaHeart } from "react-icons/fa";
import toast from "react-hot-toast";
import { colorHex } from "@/lib/colors";
import useWishlistStore from "@/store/favoriteProductStore";

function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
    const [isHovered, setIsHovered] = useState(false);
    const saved = useWishlistStore((s) => s.savedIds.includes(product._id));
    const toggle = useWishlistStore((s) => s.toggle);

    async function handleSave() {
        try {
            const res = await toggle(product._id);
            toast.success(res.message);
        } catch {
            toast.error("Could not update your wishlist");
        }
    }

    const extraColors =
        product.colors?.length > 4 ? product.colors.length - 4 : 0;

    return (
        <li
            className="group"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <div className="relative overflow-hidden rounded-2xl bg-oat-100">
                <button
                    onClick={handleSave}
                    aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
                    aria-pressed={saved}
                    className={`absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-cream/95 shadow-sm transition-opacity duration-300 group-hover:opacity-100 focus-visible:opacity-100 ${
                        saved ? "opacity-100" : "opacity-100 lg:opacity-0"
                    }`}
                >
                    {saved ? (
                        <FaHeart className="text-espresso-900" size={14} />
                    ) : (
                        <FaRegHeart className="text-espresso-700 hover:text-espresso-900" size={14} />
                    )}
                </button>
                {product.quantity === 0 && (
                    <span className="absolute left-3 top-3 z-10 rounded-full bg-cream/95 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-espresso-900 shadow-sm">
                        Sold out
                    </span>
                )}
                <Link href={`/products/${product.slug}`}>
                    <div className="aspect-[3/4] w-full">
                        {product.images[0] && <Image
                            src={isHovered && product.images[1] ? product.images[1] : product.images[0]}
                            alt={product.name}
                            width={500}
                            height={667}
                            priority={priority}
                            sizes="(min-width: 768px) 25vw, 50vw"
                            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                        />}
                    </div>
                </Link>
            </div>

            <Link href={`/products/${product.slug}`} className="mt-3 block">
                <h3 className="text-sm font-bold leading-snug text-espresso-900 [overflow-wrap:anywhere]">
                    {product.name}
                </h3>
            </Link>
            <p className="mt-1 text-sm text-espresso-700">
                {priceLabel(product)}
            </p>

            {product.colors?.length > 0 && (
                <ul className="mt-2.5 flex items-center gap-1.5">
                    {product.colors.slice(0, 4).map((color, index) => (
                        <li
                            key={index}
                            className="h-3.5 w-3.5 rounded-full border border-espresso-900/20"
                            style={{ backgroundColor: product.swatches?.[color] ?? colorHex(color) }}
                        />
                    ))}
                    {extraColors > 0 && (
                        <li className="text-[10px] text-ink-400">+{extraColors}</li>
                    )}
                </ul>
            )}
        </li>
    );
}

export default ProductCard;
