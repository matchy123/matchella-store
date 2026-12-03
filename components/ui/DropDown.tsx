'use client'

import Link from "next/link"
import { LogOut } from "@/services/auth"
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import useFirstNameStore from "@/store/usernameStore";
import { paymentsEnabled } from "@/lib/features";

export default function DropDown({ onNavigate }: { onNavigate?: () => void }) {
    const { setFirstname } = useFirstNameStore();
    const router = useRouter();

    async function handleLogOut() {
        onNavigate?.();
        try {
            const res = await LogOut();
            toast.success(res.message);
        } catch {
            /* sign out locally even if the request fails */
        }
        localStorage.removeItem('firstname');
        setFirstname('');
        router.push('/');
    }

    const item = "block w-full px-4 py-2.5 text-left text-sm text-espresso-700 transition-colors hover:bg-butter-100 hover:text-espresso-900";

    return (
        <div className="animate-nav-flyout absolute right-0 top-full z-50 mt-3 w-52 overflow-hidden rounded-2xl border border-espresso-900/10 bg-cream shadow-[0_18px_40px_-20px_rgba(62,39,35,0.35)]">
            <ul className="py-2">
                <li><Link href="/customer" onClick={onNavigate} className={item}>My account</Link></li>
                {paymentsEnabled && <li><Link href="/customer/orders" onClick={onNavigate} className={item}>Your orders</Link></li>}
                <li><Link href="/customer/wishlist" onClick={onNavigate} className={item}>Wishlist</Link></li>
                <li className="mt-1 border-t border-espresso-900/10 pt-1">
                    <button onClick={handleLogOut} className={`${item} hover:text-red-600`}>Sign out</button>
                </li>
            </ul>
        </div>
    )
}
