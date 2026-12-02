'use client';

import { useState, useEffect } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { getCart } from "@/services/cart";
import ShippingAddressForm from "@/components/forms/ShippingAddressForm";
import ShippingFormSkelenton from "@/components/ui/skelentons/ShippingFormSkelenton";
import SectionHeading from "@/components/home/SectionHeading";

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
            <SectionHeading as="h1" eyebrow="Secure checkout" title="Check" accent="out." className="mt-4" />
            <ShippingAddressForm cart={cart} />
        </div>
    );
}

export default CheckoutPage;
