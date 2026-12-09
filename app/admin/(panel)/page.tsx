'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Package, Truck, Clock, EyeOff, Plus, Bell } from 'lucide-react';
import { adminFetch } from '@/lib/adminApi';

type Stats = {
    toShip: number;
    awaiting: number;
    products: number;
    hidden: number;
    lowStock: { productId: string; product: string; colour: string; size: string; stock: number }[];
};

export default function AdminDashboard() {
    const [stats, setStats] = useState<Stats | null>(null);
    const [error, setError] = useState('');

    useEffect(() => {
        adminFetch<Stats>('/api/admin/stats').then(setStats).catch((e) => setError(e.message));
    }, []);

    const card = 'rounded-3xl bg-cream p-5 shadow-sm transition-colors hover:bg-white';
    const [alertState, setAlertState] = useState<'idle' | 'sending'>('idle');
    const [alertMsg, setAlertMsg] = useState('');
    const sendTestAlert = async () => {
        setAlertState('sending'); setAlertMsg('');
        try {
            const r = await adminFetch<{ sentTo: string }>('/api/admin/notifications/test', { method: 'POST', body: {} });
            setAlertMsg('Sent to ' + r.sentTo + '. Check your phone (and Spam, the first time).');
        } catch (e) {
            setAlertMsg((e as Error).message);
        } finally {
            setAlertState('idle');
        }
    };

    return (
        <div className="max-w-5xl">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="font-wide text-3xl text-espresso-900">Dashboard</h1>
                <Link href="/admin/products/new" className="btn btn-butter"><Plus className="h-4 w-4" /> Add product</Link>
            </div>
            {error && <p className="mt-6 text-sm text-red-600">{error}</p>}

            <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <Link href="/admin/orders?status=PAID" className={card}>
                    <Truck className="h-5 w-5 text-espresso-700" />
                    <p className="mt-3 text-3xl font-bold text-espresso-900">{stats?.toShip ?? '–'}</p>
                    <p className="text-sm text-espresso-600">Orders to ship</p>
                </Link>
                <Link href="/admin/orders?status=AWAITING_PAYMENT" className={card}>
                    <Clock className="h-5 w-5 text-espresso-700" />
                    <p className="mt-3 text-3xl font-bold text-espresso-900">{stats?.awaiting ?? '–'}</p>
                    <p className="text-sm text-espresso-600">Awaiting payment</p>
                </Link>
                <Link href="/admin/products" className={card}>
                    <Package className="h-5 w-5 text-espresso-700" />
                    <p className="mt-3 text-3xl font-bold text-espresso-900">{stats?.products ?? '–'}</p>
                    <p className="text-sm text-espresso-600">Products in the shop</p>
                </Link>
                <Link href="/admin/products" className={card}>
                    <EyeOff className="h-5 w-5 text-espresso-700" />
                    <p className="mt-3 text-3xl font-bold text-espresso-900">{stats?.hidden ?? '–'}</p>
                    <p className="text-sm text-espresso-600">Hidden products</p>
                </Link>
            </div>

            <section className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-cream p-6 shadow-sm">
                <div>
                    <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-espresso-900">Order alerts</h2>
                    <p className="mt-2 text-sm text-espresso-600">Every paid order is emailed to you. Send a sample to check it reaches your phone.</p>
                    {alertMsg && <p className="mt-2 text-sm font-bold text-espresso-900">{alertMsg}</p>}
                </div>
                <button onClick={sendTestAlert} disabled={alertState === 'sending'} className="btn btn-outline btn-sm">
                    <Bell className="h-3.5 w-3.5" /> {alertState === 'sending' ? 'Sending…' : 'Send test alert'}
                </button>
            </section>

            <section className="mt-10 rounded-3xl bg-cream p-6 shadow-sm">
                <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-espresso-900">Low stock (2 or fewer)</h2>
                {!stats ? (
                    <p className="mt-4 text-sm text-espresso-600">Loading…</p>
                ) : stats.lowStock.length === 0 ? (
                    <p className="mt-4 text-sm text-espresso-600">Everything is well stocked.</p>
                ) : (
                    <ul className="mt-4 divide-y divide-espresso-900/10">
                        {stats.lowStock.map((v, i) => (
                            <li key={i}>
                                <Link href={`/admin/products/${v.productId}`} className="flex items-center justify-between gap-4 py-3 text-sm hover:underline">
                                    <span className="text-espresso-900">
                                        <strong>{v.product}</strong> · {v.colour} · size {v.size}
                                    </span>
                                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${v.stock === 0 ? 'bg-red-50 text-red-700' : 'bg-butter-200 text-espresso-900'}`}>
                                        {v.stock === 0 ? 'Sold out' : `${v.stock} left`}
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </div>
    );
}
