'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, Package, ShoppingBag, ExternalLink, LayoutGrid, LogOut, Smartphone } from 'lucide-react';
import Logo from '@/components/shared/Logo';
import { adminFetch } from '@/lib/adminApi';

const NAV = [
    { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/admin/products', label: 'Products', icon: Package },
    { href: '/admin/arrange', label: 'Arrange shop', icon: LayoutGrid },
    { href: '/admin/orders', label: 'Orders', icon: ShoppingBag },
    { href: '/admin/payments', label: 'Payments', icon: Smartphone },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const router = useRouter();

    async function signOut() {
        await adminFetch('/api/admin/logout', { method: 'POST' }).catch(() => {});
        router.push('/admin/login');
    }

    const link = (active: boolean) =>
        `flex shrink-0 items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-bold transition-colors ${
            active ? 'bg-espresso-900 text-cream' : 'text-espresso-800 hover:bg-oat-200'
        }`;

    return (
        <div className="lg:flex">
            <aside className="border-b border-espresso-900/10 bg-cream lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:shrink-0 lg:border-b-0 lg:border-r">
                <div className="flex items-center justify-between px-4 py-4 lg:block lg:px-5 lg:py-6">
                    <Link href="/admin" className="flex items-center gap-2">
                        <Logo className="h-10 w-auto" />
                        <span className="rounded-full bg-espresso-900 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-butter">Admin</span>
                    </Link>
                </div>
                <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:px-3">
                    {NAV.map(({ href, label, icon: Icon }) => {
                        const active = href === '/admin' ? pathname === '/admin' : pathname.startsWith(href);
                        return (
                            <Link key={href} href={href} className={link(active)}>
                                <Icon className="h-4 w-4" /> {label}
                            </Link>
                        );
                    })}
                    <div className="hidden lg:mt-6 lg:block lg:border-t lg:border-espresso-900/10 lg:pt-4" />
                    <a href="/" target="_blank" rel="noopener noreferrer" className={link(false)}>
                        <ExternalLink className="h-4 w-4" /> View shop
                    </a>
                    <button onClick={signOut} className={link(false)}>
                        <LogOut className="h-4 w-4" /> Sign out
                    </button>
                </nav>
            </aside>
            <main className="min-w-0 flex-1 px-4 py-8 sm:px-8 lg:py-10">{children}</main>
        </div>
    );
}
