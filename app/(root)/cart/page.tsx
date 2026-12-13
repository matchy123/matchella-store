'use client';

import { sizeLabel } from '@/lib/sizes';
import { useState, useEffect } from "react";
import Image from '@/components/ui/ProductImage';
import Link from "next/link";
import toast from "react-hot-toast";
import { Minus, Plus, ShoppingBag, Truck, Lock } from "lucide-react";
import { getCart, removeFromCart, clearCart, updateCartItemQuantity } from "@/services/cart";
import useCartStore from "@/store/cartStore";
import LoaderDark from "@/components/ui/loaders/LoaderDark";
import CartSkeleton from "@/components/ui/skelentons/CartSkeleton";
import ProductSet1 from "@/components/shared/ProductSet1";
import SectionHeading from "@/components/home/SectionHeading";
import { formatKES } from "@/lib/format";
import { siteConfig } from "@/lib/site";
import { paymentsEnabled } from "@/lib/features";
import { whatsappOrderLink } from "@/lib/whatsappOrder";
import { FaWhatsapp } from "react-icons/fa";

function CartPage() {
  const [cart, setCart] = useState<Cart | null>(null);
  const { setGlobalCart } = useCartStore();
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadingItemId, setLoadingItemId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState(false);

  useEffect(() => {
    async function fetchCartItems() {
      try {
        const res = await getCart();
        setCart(res.cart);
      } catch (err: any) {
        if (err?.response?.status === 401) setNeedsAuth(true);
        else setError(err?.response?.data?.message || "Failed to load your bag");
      } finally {
        setInitialLoading(false);
      }
    }
    fetchCartItems();
  }, []);

  // API response from the cart service (the store keeps its own lighter Cart type)
  function update(res: any) {
    setCart(res.cart);
    setGlobalCart(res.cart);
  }

  const handleQuantity = async (productId: string, size: string, color: string, quantity: number) => {
    if (quantity < 1) return;
    try {
      setLoadingItemId(`${productId}-${size}-${color}`);
      update(await updateCartItemQuantity(productId, size, color, quantity));
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Could not update quantity");
    } finally {
      setLoadingItemId(null);
    }
  };

  const handleDelete = async (productId: string, size: string, color: string) => {
    try {
      setLoadingItemId(`${productId}-${size}-${color}`);
      const res = await removeFromCart(productId, size, color);
      update(res);
      toast.success(res.message);
    } catch {
      toast.error("Could not remove item");
    } finally {
      setLoadingItemId(null);
    }
  };

  const handleClearCart = async () => {
    try {
      const res = await clearCart();
      update(res);
      toast.success(res.message);
    } catch {
      toast.error("Could not clear your bag");
    }
  };

  if (initialLoading) return <CartSkeleton />;

  if (needsAuth || !cart) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-24 text-center sm:px-6 lg:px-10">
        <p className="text-sm text-espresso-700">
          {needsAuth ? "Sign in to see your bag." : error ?? "Your bag is unavailable right now."}
        </p>
        <Link href={needsAuth ? "/sign-in" : "/products"} className="btn btn-butter mt-6">
          {needsAuth ? "Sign in" : "Continue shopping"}
        </Link>
      </div>
    );
  }

  const isEmpty = cart.items.length === 0;
  const stockOf = (item: CartItem) => item.stock ?? Number(item.product.quantity);
  const isAnyOutOfStock = cart.items.some((item) => stockOf(item) < item.quantity);
  const itemCount = cart.items.reduce((n, i) => n + i.quantity, 0);
  const toFreeDelivery = siteConfig.freeDeliveryThreshold - cart.subtotal;
  const freeProgress = Math.min(100, (cart.subtotal / siteConfig.freeDeliveryThreshold) * 100);

  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 lg:px-10 lg:pt-14">
        <SectionHeading as="h1" eyebrow={isEmpty ? "Your bag" : `${itemCount} ${itemCount === 1 ? "item" : "items"}`} title="Your" accent="bag." />

        {isEmpty ? (
          <div className="mt-10 rounded-3xl bg-oat-100 px-6 py-20 text-center">
            <ShoppingBag strokeWidth={1.25} className="mx-auto h-10 w-10 text-espresso-500" />
            <h2 className="mt-5 font-display text-3xl text-espresso-900">Your bag is empty</h2>
            <p className="mt-2 text-sm text-espresso-600">Find your new favourite cotton set.</p>
            <Link href="/products" className="btn btn-butter mt-7">Shop pajamas</Link>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-[1fr_400px]">
            {/* Line items */}
            <div>
              {/* Free delivery progress */}
              <div className="rounded-2xl bg-oat-100 p-4">
                <p className="flex items-center gap-2 text-sm text-espresso-800">
                  <Truck className="h-4 w-4 text-espresso-700" />
                  {toFreeDelivery > 0 ? (
                    <span>Add <strong className="text-espresso-900">{formatKES(toFreeDelivery)}</strong> more for free Nairobi delivery</span>
                  ) : (
                    <strong className="text-espresso-900">You&apos;ve unlocked free Nairobi delivery</strong>
                  )}
                </p>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-cream">
                  <div className="h-full rounded-full bg-espresso-900 transition-all duration-500" style={{ width: `${freeProgress}%` }} />
                </div>
              </div>

              <ul className="mt-4 divide-y divide-espresso-900/10">
                {cart.items.map((item, index) => {
                  const id = `${item.product._id}-${item.size}-${item.color}`;
                  const isLoading = loadingItemId === id;
                  const outOfStock = stockOf(item) === 0;
                  return (
                    <li key={index} className={`flex gap-4 py-6 sm:gap-6 ${isLoading ? "opacity-60" : ""}`}>
                      <Link href={`/products/${item.product.slug}`} className="relative aspect-[4/5] w-24 shrink-0 overflow-hidden rounded-2xl bg-oat-100 sm:w-28">
                        {item.product.images?.[0] && (
                          <Image src={item.product.images[0]} alt={item.product.name} fill sizes="112px" className="object-cover" />
                        )}
                      </Link>

                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0">
                            <Link href={`/products/${item.product.slug}`} className="block text-sm font-bold leading-snug text-espresso-900 hover:underline">
                              {item.product.name}
                            </Link>
                            <p className="mt-1 text-xs text-espresso-600">
                              {item.color} · {sizeLabel(item.size)}
                            </p>
                            {outOfStock && (
                              <span className="mt-2 inline-block rounded-full bg-red-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-red-700">
                                Sold out
                              </span>
                            )}
                          </div>
                          <p className="shrink-0 text-sm font-bold text-espresso-900">{formatKES(item.subtotal)}</p>
                        </div>

                        <div className="mt-auto flex items-center justify-between pt-4">
                          <div className="flex h-9 items-center rounded-full border border-espresso-900/20">
                            <button
                              className="flex h-full w-9 items-center justify-center text-espresso-900 disabled:text-espresso-900/30"
                              onClick={() => handleQuantity(item.product._id, item.size, item.color, item.quantity - 1)}
                              disabled={item.quantity <= 1 || isLoading}
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-6 text-center text-xs font-bold text-espresso-900">{isLoading ? <LoaderDark /> : item.quantity}</span>
                            <button
                              className="flex h-full w-9 items-center justify-center text-espresso-900 disabled:text-espresso-900/30"
                              onClick={() => handleQuantity(item.product._id, item.size, item.color, item.quantity + 1)}
                              disabled={item.quantity >= stockOf(item) || isLoading}
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <button
                            className="text-xs text-espresso-600 underline underline-offset-4 transition-colors hover:text-red-600"
                            onClick={() => handleDelete(item.product._id, item.size, item.color)}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <button onClick={handleClearCart} className="mt-2 text-xs text-espresso-600 underline underline-offset-4 hover:text-espresso-900">
                Clear bag
              </button>
            </div>

            {/* Summary */}
            <aside className="lg:sticky lg:top-28 lg:h-fit">
              <div className="rounded-3xl bg-oat-100 p-6 sm:p-7">
                <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-espresso-900">Order summary</h2>
                <dl className="mt-5 space-y-3 text-sm">
                  <div className="flex justify-between text-espresso-700">
                    <dt>Subtotal</dt>
                    <dd className="font-bold text-espresso-900">{formatKES(cart.subtotal)}</dd>
                  </div>
                  <div className="flex justify-between text-espresso-700">
                    <dt>Delivery</dt>
                    <dd>{cart.subtotal >= siteConfig.freeDeliveryThreshold ? 'Free in Nairobi' : 'Confirmed after ordering'}</dd>
                  </div>
                  <div className="flex justify-between border-t border-espresso-900/10 pt-4 text-base font-bold text-espresso-900">
                    <dt>Total</dt>
                    <dd>{formatKES(cart.subtotal)}</dd>
                  </div>
                </dl>

                {isAnyOutOfStock ? (
                  <>
                    <button disabled className="btn btn-butter mt-6 w-full">Checkout</button>
                    <p className="mt-3 text-center text-xs text-red-600">Remove sold-out items to continue.</p>
                  </>
                ) : paymentsEnabled ? (
                  <>
                    <Link href="/checkout" className="btn btn-butter mt-6 w-full">Checkout</Link>
                    <a href={whatsappOrderLink(cart.items, cart.subtotal)} target="_blank" rel="noopener noreferrer" className="btn btn-outline mt-3 w-full">
                      <FaWhatsapp className="h-4 w-4" /> Ask or order on WhatsApp
                    </a>
                  </>
                ) : (
                  <a href={whatsappOrderLink(cart.items, cart.subtotal)} target="_blank" rel="noopener noreferrer" className="btn btn-butter mt-6 w-full">
                    <FaWhatsapp className="h-4 w-4" /> Order on WhatsApp
                  </a>
                )}
                <Link href="/products" className="mt-3 block text-center text-xs text-espresso-600 underline underline-offset-4 hover:text-espresso-900">
                  Continue shopping
                </Link>
                {paymentsEnabled ? (
                  <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-espresso-500">
                    <Lock className="h-3 w-3" /> Secure checkout
                  </p>
                ) : (
                  <p className="mt-5 text-center text-[11px] leading-relaxed text-espresso-500">
                    Your bag opens in WhatsApp. Send it and we&apos;ll confirm delivery and how to pay.
                  </p>
                )}
              </div>
            </aside>
          </div>
        )}
      </div>

      <ProductSet1 header="You might also like" subheader="Complete the set" />
    </>
  );
}

export default CartPage;
