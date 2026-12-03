'use client';

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Package, Heart, MessageCircle, ChevronRight } from "lucide-react";
import SectionHeading from "@/components/home/SectionHeading";
import AccountNav from "@/components/account/AccountNav";
import SignInPrompt from "@/components/account/SignInPrompt";
import LoaderDark from "@/components/ui/loaders/LoaderDark";
import { getMe, getUserOrders } from "@/services/order";
import { LogOut } from "@/services/auth";
import useFirstNameStore from "@/store/usernameStore";
import useWishlistStore from "@/store/favoriteProductStore";
import { formatKES } from "@/lib/format";
import { siteConfig } from "@/lib/site";
import { paymentsEnabled } from "@/lib/features";

type Profile = { firstname: string; lastname: string; email: string; phoneNumber: string; emailVerified: boolean; googleLinked: boolean; canConfirmEmail?: boolean };

export default function AccountPage() {
    const router = useRouter();
    const { setFirstname } = useFirstNameStore();
    const wishlistCount = useWishlistStore((s) => s.savedIds.length);
    const [user, setUser] = useState<Profile | null>(null);
    const [latest, setLatest] = useState<Order | null>(null);
    const [orderCount, setOrderCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [signedOut, setSignedOut] = useState(false);

    useEffect(() => {
        Promise.all([getMe(), getUserOrders()])
            .then(([me, o]) => {
                setUser(me.user);
                setOrderCount(o.orders?.length ?? 0);
                setLatest(o.orders?.[0] ?? null);
            })
            .catch((err) => {
                if (err?.response?.status === 401) setSignedOut(true);
            })
            .finally(() => setLoading(false));
    }, []);

    async function handleSignOut() {
        try {
            const res = await LogOut();
            toast.success(res.message);
        } catch {
            /* sign out locally anyway */
        }
        localStorage.removeItem("firstname");
        setFirstname("");
        router.push("/");
    }

    const tile = "group flex items-center gap-4 rounded-2xl bg-oat-100 p-5 transition-colors hover:bg-oat-200";

    return (
        <div className="mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 lg:px-10 lg:pt-14">
            <SectionHeading as="h1" eyebrow="Your account" title={user ? `Hi, ${user.firstname}` : "My"} accent={user ? undefined : "account."} />
            <AccountNav />

            {loading ? (
                <div className="mt-16 flex justify-center"><LoaderDark /></div>
            ) : signedOut || !user ? (
                <SignInPrompt
                    title="Sign in to your account"
                    text={paymentsEnabled ? "Track your orders, see your saved sets and check out faster." : "See your saved sets and keep your bag on every device."}
                />
            ) : (
                <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_360px]">
                    <div className="space-y-6">
                        {/* Latest order */}
                        {paymentsEnabled && (
                        <section className="rounded-3xl border border-espresso-900/10 p-6">
                            <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-espresso-900">Latest order</h2>
                            {latest ? (
                                <Link href={`/customer/orders/${latest._id}/details`} className="mt-4 flex items-center justify-between gap-4 rounded-2xl bg-oat-100 p-4 hover:bg-oat-200">
                                    <div>
                                        <p className="text-sm font-bold text-espresso-900">{latest.paymentReference ?? latest._id}</p>
                                        <p className="mt-0.5 text-xs text-espresso-600">
                                            {latest.items.length} {latest.items.length === 1 ? "item" : "items"} · {formatKES(latest.totalAmount)} · {latest.orderStatus}
                                        </p>
                                    </div>
                                    <ChevronRight className="h-4 w-4 text-espresso-600" />
                                </Link>
                            ) : (
                                <p className="mt-3 text-sm text-espresso-600">
                                    No orders yet. <Link href="/products" className="font-bold text-espresso-900 underline underline-offset-4">Find your first set</Link>.
                                </p>
                            )}
                        </section>
                        )}

                        {/* Shortcuts */}
                        <div className={`grid gap-4 ${paymentsEnabled ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
                            {paymentsEnabled && (
                                <Link href="/customer/orders" className={tile}>
                                    <Package className="h-5 w-5 text-espresso-700" />
                                    <span className="text-sm font-bold text-espresso-900">Orders <span className="font-normal text-espresso-600">({orderCount})</span></span>
                                </Link>
                            )}
                            <Link href="/customer/wishlist" className={tile}>
                                <Heart className="h-5 w-5 text-espresso-700" />
                                <span className="text-sm font-bold text-espresso-900">Wishlist <span className="font-normal text-espresso-600">({wishlistCount})</span></span>
                            </Link>
                            <a href={`https://wa.me/${siteConfig.whatsappNumber}`} target="_blank" rel="noopener noreferrer" className={tile}>
                                <MessageCircle className="h-5 w-5 text-espresso-700" />
                                <span className="text-sm font-bold text-espresso-900">Get help</span>
                            </a>
                        </div>
                    </div>

                    {/* Details */}
                    <aside className="h-fit rounded-3xl bg-oat-100 p-6">
                        <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-espresso-900">Your details</h2>
                        <dl className="mt-5 space-y-4 text-sm">
                            <div>
                                <dt className="text-xs text-espresso-600">Name</dt>
                                <dd className="mt-0.5 font-bold text-espresso-900">{user.firstname} {user.lastname}</dd>
                            </div>
                            <div>
                                <dt className="text-xs text-espresso-600">Email</dt>
                                <dd className="mt-0.5 break-all font-bold text-espresso-900">{user.email}</dd>
                                <dd className="mt-1 text-xs">
                                    {user.emailVerified ? (
                                        <span className="text-[#3F6630]">✓ Confirmed{user.googleLinked ? " · Google linked" : ""}</span>
                                    ) : user.canConfirmEmail ? (
                                        <Link href="/verify-email" className="font-bold text-red-700 underline underline-offset-4">Not confirmed: confirm now</Link>
                                    ) : null}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-xs text-espresso-600">Phone</dt>
                                <dd className="mt-0.5 font-bold text-espresso-900">{user.phoneNumber || <span className="font-normal text-espresso-600">Not added yet (asked at checkout)</span>}</dd>
                            </div>
                        </dl>
                        <button onClick={handleSignOut} className="btn btn-outline mt-6 w-full">Sign out</button>
                    </aside>
                </div>
            )}
        </div>
    );
}
