'use client';

import { sizeLabel } from '@/lib/sizes';
import { useState, useEffect } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { getCart } from "@/services/cart";
import ShippingAddressForm from "@/components/forms/ShippingAddressForm";
import ShippingFormSkelenton from "@/components/ui/skelentons/ShippingFormSkelenton";
import SectionHeading from "@/components/home/SectionHeading";
import { FaWhatsapp } from "react-icons/fa";
import { paymentsEnabled } from "@/lib/features";
import { whatsappOrderLink } from "@/lib/whatsappOrder";
import { formatKES } from "@/lib/format";

function CheckoutPage() {
    const [cart, setCart] = useState<Cart | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        getCart()
            .then((res) => setCart(res.cart))
            .catch((err) => setError(err?.response?.data?.message || "Failed to load your bag"))
            .finally(() => setLoading(false));
    }, []);

    if (loading) return <ShippingFormSkelenton />;

    if (error || !cart || cart.items.length === 0) {
        return (
            <div className="mx-auto max-w-7xl px-4 py-24 text-center sm:px-6 lg:px-10">
                <h1 className="font-display text-4xl text-espresso-900">{error ?? "Your bag is empty"}</h1>
                <p className="mt-2 text-sm text-espresso-600">Add a cotton set to your bag to check out.</p>
                <Link href="/products" className="btn btn-butter mt-7">Shop pajamas</Link>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 lg:px-10 lg:pt-10">
            <Link href="/cart" className="inline-flex items-center gap-1 text-xs text-espresso-600 hover:text-espresso-900">
                <ChevronLeft className="h-3.5 w-3.5" /> Back to bag
            </Link>
            {paymentsEnabled ? (
                <>
                    <SectionHeading as="h1" eyebrow="Secure checkout" title="Check" accent="out." className="mt-4" titleClassName="text-butter-600" />
                    <ShippingAddressForm cart={cart} />
                </>
            ) : (
                <>
                    <SectionHeading as="h1" eyebrow="Checkout" title="Order on" accent="WhatsApp." className="mt-4" />
                    <div className="mt-10 max-w-xl rounded-3xl bg-oat-100 p-6 sm:p-8">
                        <ul className="space-y-2 text-sm text-espresso-800">
                            {cart.items.map((item, i) => (
                                <li key={i} className="flex justify-between gap-4">
                                    <span>{item.quantity} × {item.product.name} <span className="text-espresso-600">({item.color}, {sizeLabel(item.size).toLowerCase()})</span></span>
                                    <span className="shrink-0 text-espresso-900">{formatKES(item.subtotal)}</span>
                                </li>
                            ))}
                        </ul>
                        <p className="mt-4 flex justify-between border-t border-espresso-900/10 pt-4 font-bold text-espresso-900">
                            <span>Subtotal</span><span>{formatKES(cart.subtotal)}</span>
                        </p>
                        <p className="mt-5 text-sm text-espresso-700">
                            Send us your bag on WhatsApp. We&apos;ll confirm your sizes, delivery and how to pay.
                        </p>
                        <a href={whatsappOrderLink(cart.items, cart.subtotal)} target="_blank" rel="noopener noreferrer" className="btn btn-butter mt-6 h-14 w-full">
                            <FaWhatsapp className="h-4 w-4" /> Send order on WhatsApp
                        </a>
                    </div>
                </>
            )}
        </div>
    );
}

export default CheckoutPage;
