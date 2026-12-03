'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { paymentsEnabled } from '@/lib/features';

const tabs = [
    { href: '/customer', label: 'My account' },
    // online orders only exist once M-Pesa checkout is on; WhatsApp orders live in the chat
    ...(paymentsEnabled ? [{ href: '/customer/orders', label: 'Orders' }] : []),
    { href: '/customer/wishlist', label: 'Wishlist' },
];

// Tabs shown at the top of every account page
export default function AccountNav() {
    const pathname = usePathname();
    return (
        <nav className="mt-6 flex gap-2 overflow-x-auto pb-1">
            {tabs.map((t) => {
                const active = t.href === '/customer' ? pathname === '/customer' : pathname.startsWith(t.href);
                return (
                    <Link
                        key={t.href}
                        href={t.href}
                        className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                            active ? 'bg-espresso-900 text-cream' : 'bg-oat-100 text-espresso-800 hover:bg-oat-200'
                        }`}
                    >
                        {t.label}
                    </Link>
                );
            })}
        </nav>
    );
}
