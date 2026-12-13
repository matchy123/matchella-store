'use client';

import { priceFor, priceLabel } from "@/lib/price";
import { useState, useEffect } from "react";
import Link from "next/link";
import Image from '@/components/ui/ProductImage';
import toast from "react-hot-toast";
import { FaHeart, FaRegHeart } from "react-icons/fa";
import { X, Truck, RefreshCw, Ruler, ChevronDown, Minus, Plus } from "lucide-react";
import { getProductBySlug } from "@/services/product";
import { addToCart } from "@/services/cart";
import useWishlistStore from "@/store/favoriteProductStore";
import useCartStore from "@/store/cartStore";
import { validateCartInputs } from "@/lib/validate";
import Loader from "@/components/ui/loaders/Loader";
import LoaderDark from "@/components/ui/loaders/LoaderDark";
import ProductSet1 from "@/components/shared/ProductSet1";
import SlugPageSkelenton from "@/components/ui/skelentons/SlugPageSkelenton";
import { formatKES, titleFromSlug } from "@/lib/format";
import { colorHex } from "@/lib/colors";
import { siteConfig } from "@/lib/site";
import { ONE_SIZE } from "@/lib/sizes";

const CATEGORY_LABEL: Record<string, string> = {
    "pajama-sets": "Pajama set",
    "shorts-sets": "Short pajama set", // for when short sets are added
    bonnets: "Bonnet",
    scrunchies: "Scrunchie",
};

function Accordion({ title, children, defaultOpen = false }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
    const [open, setOpen] = useState(defaultOpen);
    return (
        <div className="border-b border-espresso-900/10">
            <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                aria-expanded={open}
                className="flex w-full items-center justify-between py-4 text-left text-xs font-bold uppercase tracking-[0.12em] text-espresso-900"
            >
                {title}
                <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
            </button>
            {open && <div className="pb-5 text-sm leading-relaxed text-espresso-700">{children}</div>}
        </div>
    );
}

// The product arrives already loaded from the server (app/(products)/products/[slug]/page.tsx), so it is in the page's HTML.
function ProductView({ slug, initialProduct }: { slug: string; initialProduct: Product | null }) {
    const [product, setProduct] = useState<Product | null>(initialProduct);
    const [initialLoading, setInitialLoading] = useState(!initialProduct);
    const [loading, setLoading] = useState(false);
    const [wishlistLoading, setWishlistLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const { setGlobalCart } = useCartStore();
    const saved = useWishlistStore((s) => (product ? s.savedIds.includes(product._id) : false));
    const toggleWishlist = useWishlistStore((s) => s.toggle);

    const [selectedQuantity, setSelectedQuantity] = useState(1);
    const [selectedSize, setSelectedSize] = useState("");
    // start on the first colour so its photos and sizes show straight away
    const [selectedColor, setSelectedColor] = useState(initialProduct?.colors?.[0] ?? "");

    const [activeImage, setActiveImage] = useState(0);
    const [isModalOpen, setIsModalOpen] = useState(false);

    useEffect(() => {
        if (initialProduct) return; // already have it from the server
        async function fetchProduct() {
            setInitialLoading(true);
            try {
                const res = await getProductBySlug(slug);
                setProduct(res.product);
                // start on the first colour so its photos and sizes show straight away
                if (res.product?.colors?.length) setSelectedColor(res.product.colors[0]);
            } catch (err: any) {
                setError(err?.response?.data?.message || err?.message || "Failed to load this product");
            } finally {
                setInitialLoading(false);
            }
        }
        fetchProduct();
    }, [slug, initialProduct]);

    useEffect(() => {
        function onKey(e: KeyboardEvent) {
            if (e.key === "Escape") setIsModalOpen(false);
        }
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, []);

    const handleAddToCart = async () => {
        const size = product?.sizes.length === 1 && product.sizes[0] === ONE_SIZE ? ONE_SIZE : selectedSize;
        const validationErrors = validateCartInputs(selectedColor, size, selectedQuantity);
        if (validationErrors) {
            toast.error(validationErrors);
            return;
        }
        try {
            setLoading(true);
            const res = await addToCart(product!._id, selectedQuantity, size, selectedColor);
            setGlobalCart(res.cart);
            toast.success(res.message);
        } catch (err: any) {
            toast.error(err?.response?.data?.message || "Could not add to bag");
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        if (!product) return;
        try {
            setWishlistLoading(true);
            const res = await toggleWishlist(product._id);
            toast.success(res.message);
        } catch (err: any) {
            toast.error(err?.response?.data?.message || "Could not save this item");
        } finally {
            setWishlistLoading(false);
        }
    };

    if (initialLoading) return <SlugPageSkelenton />;

    if (!product) {
        return (
            <div className="mx-auto max-w-7xl px-4 py-32 text-center sm:px-6 lg:px-10">
                <p className="text-sm text-espresso-700">{error ?? "Product not found"}</p>
                <Link href="/products" className="btn btn-outline mt-6">Back to shop</Link>
            </div>
        );
    }

    const gender = product.gender?.gender ?? "";
    const isAccessory = gender === "accessories";
    const outOfStock = product.quantity === 0;
    // one-size items (scrunchies) need no size picker: the size is chosen for the customer
    const oneSize = product.sizes.length === 1 && product.sizes[0] === ONE_SIZE;
    const size = oneSize ? ONE_SIZE : selectedSize;
    // bonnets cost differently per size; before a size is picked the lowest price is used
    const unitPrice = size ? priceFor(product, size) : product.price;

    // Photos and stock for the chosen colour
    const gallery = (selectedColor && product.colorImages?.[selectedColor]?.length ? product.colorImages[selectedColor] : product.images) ?? [];
    const stockFor = (size: string) =>
        product.variants ? product.variants.find((v) => v.color === selectedColor && v.size === size)?.stock ?? 0 : product.quantity;
    const selectedStock = size ? stockFor(size) : null;
    const colourStock = product.variants
        ? product.variants.filter((v) => v.color === selectedColor).reduce((sum, v) => sum + v.stock, 0)
        : product.quantity;
    const shownStock = selectedStock ?? colourStock;
    const stock =
        outOfStock || shownStock === 0
            ? { label: size && !oneSize ? `Size ${size} sold out` : "Sold out", cls: "bg-red-50 text-red-700" }
            : selectedStock !== null && selectedStock <= 3
            ? { label: `Only ${selectedStock} left`, cls: "bg-butter-200 text-espresso-900" }
            : { label: "In stock", cls: "bg-[#E6EFDD] text-[#3F6630]" };
    const cannotAdd = outOfStock || selectedStock === 0 || colourStock === 0;

    function chooseColor(color: string) {
        setSelectedColor(color);
        setActiveImage(0);
        // keep the size only if it's in stock in the new colour
        if (selectedSize && product?.variants && !product.variants.find((v) => v.color === color && v.size === selectedSize && v.stock > 0)) {
            setSelectedSize("");
        }
        setSelectedQuantity(1);
    }

    const optionBase = "inline-flex h-10 items-center justify-center rounded-full border px-4 text-xs font-medium transition-colors";

    return (
        <>
            <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-10 lg:pt-8">
                <nav className="font-mono text-[11px] uppercase tracking-[0.1em] text-espresso-500">
                    <Link href="/" className="hover:text-espresso-900">Home</Link>
                    <span className="px-1.5">/</span>
                    <Link href={`/products/collections/${gender}`} className="hover:text-espresso-900">{titleFromSlug(gender)}</Link>
                    <span className="px-1.5">/</span>
                    <span className="text-espresso-800">{product.name}</span>
                </nav>

                <div className="mt-6 grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-[1.1fr_1fr] xl:gap-x-16">
                    {/* Gallery */}
                    <div className="lg:flex lg:flex-row-reverse lg:gap-4">
                        <button
                            type="button"
                            onClick={() => setIsModalOpen(true)}
                            aria-label="Zoom image"
                            className="relative block aspect-[4/5] w-full cursor-zoom-in overflow-hidden rounded-3xl bg-oat-100"
                        >
                            <Image
                                src={gallery[activeImage] ?? gallery[0]}
                                alt={selectedColor ? `${product.name} in ${selectedColor}` : product.name}
                                fill
                                priority
                                sizes="(min-width: 1024px) 50vw, 100vw"
                                className="object-cover"
                            />
                        </button>

                        {gallery.length > 1 && (
                            <div className="mt-3 flex gap-3 lg:mt-0 lg:w-20 lg:shrink-0 lg:flex-col">
                                {gallery.map((img, index) => (
                                    <button
                                        key={index}
                                        onMouseEnter={() => setActiveImage(index)}
                                        onClick={() => setActiveImage(index)}
                                        aria-label={`Show image ${index + 1}`}
                                        className={`relative aspect-[4/5] w-16 overflow-hidden rounded-xl bg-oat-100 transition lg:w-full ${
                                            activeImage === index ? "ring-2 ring-espresso-900 ring-offset-2 ring-offset-cream" : "opacity-60 hover:opacity-100"
                                        }`}
                                    >
                                        <Image src={img} alt="" fill sizes="80px" className="object-cover" />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Info */}
                    <div className="lg:sticky lg:top-28 lg:h-fit">
                        <p className="eyebrow">{titleFromSlug(gender)} · {CATEGORY_LABEL[product.category] ?? titleFromSlug(product.category)}</p>
                        <h1 className="mt-3 font-display text-4xl leading-[1.05] text-espresso-900 sm:text-5xl">{product.name}</h1>
                        <div className="mt-4 flex items-center gap-3">
                            <p className="text-xl font-bold text-espresso-900">{size ? formatKES(unitPrice) : priceLabel(product)}</p>
                            <span className={`rounded-full px-3 py-1 text-[11px] font-bold ${stock.cls}`}>{stock.label}</span>
                        </div>

                        {/* Colour */}
                        <div className="mt-8">
                            <p className="text-xs font-bold uppercase tracking-[0.12em] text-espresso-900">
                                Colour {selectedColor && <span className="ml-1 font-normal normal-case tracking-normal text-espresso-600">· {selectedColor}</span>}
                            </p>
                            <div className="mt-3 flex flex-wrap gap-2.5">
                                {product.colors.map((color) => (
                                    <button
                                        key={color}
                                        onClick={() => chooseColor(color)}
                                        aria-label={color}
                                        aria-pressed={selectedColor === color}
                                        title={color}
                                        className={`h-9 w-9 rounded-full border border-espresso-900/15 transition ${
                                            selectedColor === color ? "ring-2 ring-espresso-900 ring-offset-2 ring-offset-cream" : "hover:scale-105"
                                        }`}
                                        style={{ backgroundColor: product.swatches?.[color] ?? colorHex(color) }}
                                    />
                                ))}
                            </div>
                        </div>

                        {/* Size */}
                        {!oneSize && <div className="mt-7">
                            <div className="flex items-center justify-between">
                                <p className="text-xs font-bold uppercase tracking-[0.12em] text-espresso-900">Size</p>
                                {!isAccessory && (
                                    <Link href="/size-guide" className="inline-flex items-center gap-1.5 text-xs text-espresso-600 underline underline-offset-4 hover:text-espresso-900">
                                        <Ruler className="h-3.5 w-3.5" /> Size guide
                                    </Link>
                                )}
                            </div>
                            <div className="mt-3 flex flex-wrap gap-2">
                                {product.sizes.map((size) => {
                                    const soldOut = stockFor(size) === 0;
                                    return (
                                        <button
                                            key={size}
                                            onClick={() => {
                                                setSelectedSize((s) => (s === size ? "" : size));
                                                setSelectedQuantity(1);
                                            }}
                                            disabled={soldOut}
                                            aria-pressed={selectedSize === size}
                                            aria-label={soldOut ? `Size ${size}, sold out` : `Size ${size}`}
                                            className={`${optionBase} min-w-[3.25rem] ${
                                                soldOut
                                                    ? "cursor-not-allowed border-espresso-900/10 text-espresso-900/30 line-through"
                                                    : selectedSize === size
                                                    ? "border-espresso-900 bg-espresso-900 text-cream"
                                                    : "border-espresso-900/20 text-espresso-900 hover:border-espresso-900"
                                            }`}
                                        >
                                            {size}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>}

                        {/* Quantity + add */}
                        <div className="mt-8 flex gap-3">
                            <div className="flex h-12 items-center rounded-full border border-espresso-900/20">
                                <button
                                    onClick={() => setSelectedQuantity((q) => Math.max(1, q - 1))}
                                    disabled={selectedQuantity <= 1}
                                    className="flex h-full w-11 items-center justify-center text-espresso-900 disabled:text-espresso-900/30"
                                    aria-label="Decrease quantity"
                                >
                                    <Minus className="h-3.5 w-3.5" />
                                </button>
                                <span className="w-6 text-center text-sm font-bold text-espresso-900">{selectedQuantity}</span>
                                <button
                                    onClick={() => setSelectedQuantity((q) => Math.min(selectedStock ?? 1, q + 1))}
                                    disabled={selectedStock === null || selectedQuantity >= selectedStock}
                                    className="flex h-full w-11 items-center justify-center text-espresso-900 disabled:text-espresso-900/30"
                                    aria-label="Increase quantity"
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                </button>
                            </div>
                            <button onClick={handleAddToCart} disabled={cannotAdd || loading} className="btn btn-butter h-12 flex-1">
                                {loading ? (
                                    <Loader />
                                ) : cannotAdd ? (
                                    "Sold out"
                                ) : (
                                    <>Add to bag<span className="hidden sm:inline">&nbsp;· {formatKES(unitPrice * selectedQuantity)}</span></>
                                )}
                            </button>
                            <button
                                onClick={handleSave}
                                disabled={wishlistLoading}
                                aria-label={saved ? "Saved to wishlist" : "Save to wishlist"}
                                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-espresso-900/20 text-espresso-900 transition-colors hover:border-espresso-900"
                            >
                                {wishlistLoading ? <LoaderDark /> : saved ? <FaHeart className="h-4 w-4" /> : <FaRegHeart className="h-4 w-4" />}
                            </button>
                        </div>

                        {/* Delivery & exchanges */}
                        <ul className="mt-6 space-y-3 rounded-2xl bg-oat-100 p-5 text-sm text-espresso-800">
                            <li className="flex items-start gap-3">
                                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-espresso-700" />
                                <span>
                                    <strong className="text-espresso-900">Free Nairobi delivery</strong> on orders over {formatKES(siteConfig.freeDeliveryThreshold)}.
                                    Delivered across Kenya in {siteConfig.delivery.countrywideDays}.
                                </span>
                            </li>
                            <li className="flex items-start gap-3">
                                <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-espresso-700" />
                                <span>
                                    <strong className="text-espresso-900">Easy size exchanges</strong> within {siteConfig.exchangeDays} days.
                                </span>
                            </li>
                        </ul>

                        {/* Details */}
                        <div className="mt-6 border-t border-espresso-900/10">
                            <Accordion title="Description" defaultOpen>
                                <p>{product.description}</p>
                            </Accordion>
                            {!isAccessory && (
                                <Accordion title="Fabric & care">
                                    <ul className="space-y-1.5 [&_li]:ml-5 [&_li]:list-disc">
                                        <li>High-quality, breathable cotton.</li>
                                        <li>Machine wash cold on a gentle cycle, with similar colours.</li>
                                        <li>Line dry in the shade and iron on low if needed.</li>
                                    </ul>
                                </Accordion>
                            )}
                            <Accordion title="Delivery & exchanges">
                                <p>
                                    Nairobi: {siteConfig.delivery.nairobiDays}. Rest of Kenya: {siteConfig.delivery.countrywideDays}. See{" "}
                                    <Link href="/delivery" className="font-bold text-espresso-900 underline underline-offset-4">delivery details</Link> and our{" "}
                                    <Link href="/exchanges" className="font-bold text-espresso-900 underline underline-offset-4">exchange policy</Link>.
                                </p>
                            </Accordion>
                        </div>
                    </div>
                </div>
            </div>

            {isModalOpen && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-espresso-950/90 p-4" onClick={() => setIsModalOpen(false)}>
                    <button onClick={() => setIsModalOpen(false)} aria-label="Close" className="absolute right-5 top-5 text-cream/80 transition-colors hover:text-cream">
                        <X className="h-6 w-6" />
                    </button>
                    <div className="relative h-[88vh] w-full max-w-3xl" onClick={(e) => e.stopPropagation()}>
                        <Image src={gallery[activeImage] ?? gallery[0]} alt={product.name} fill sizes="90vw" className="object-contain" />
                    </div>
                </div>
            )}

            <ProductSet1 header="You might also like" subheader="More cotton favourites" />
        </>
    );
}

export default ProductView;
