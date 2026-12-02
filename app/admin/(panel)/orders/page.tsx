'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { adminFetch, ORDER_STATUS_LABEL, ORDER_STATUS_STYLE } from '@/lib/adminApi';
import { formatKES } from '@/lib/format';

type Row = { reference: string; name: string; county: string; total: number; status: string; itemCount: number; createdAt: string };
const FILTERS = ['', 'PAID', 'SHIPPED', 'DELIVERED', 'AWAITING_PAYMENT', 'CANCELLED'];

function OrdersList() {
    const params = useSearchParams();
    const [status, setStatus] = useState(params.get('status') ?? '');
    const [orders, setOrders] = useState<Row[] | null>(null);
    const [error, setError] = useState('');

    useEffect(() => {
        setOrders(null);
        adminFetch<{ orders: Row[] }>(`/api/admin/orders${status ? `?status=${status}` : ''}`)
            .then((d) => setOrders(d.orders))
            .catch((e) => setError(e.message));
    }, [status]);

    return (
        <div className="max-w-6xl">
            <h1 className="font-wide text-3xl text-espresso-900">Orders</h1>
            <div className="mt-6 flex gap-2 overflow-x-auto pb-1">
                {FILTERS.map((f) => (
                    <button
                        key={f || 'all'}
                        onClick={() => setStatus(f)}
                        className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                            status === f ? 'bg-espresso-900 text-cream' : 'bg-cream text-espresso-800 hover:bg-oat-200'
                        }`}
                    >
                        {f ? ORDER_STATUS_LABEL[f] : 'All'}
                    </button>
                ))}
            </div>
            {error && <p className="mt-6 text-sm text-red-600">{error}</p>}

            <div className="mt-6 overflow-x-auto rounded-3xl bg-cream shadow-sm">
                <table className="w-full min-w-[720px] text-left text-sm">
                    <thead className="border-b border-espresso-900/10 text-xs uppercase tracking-[0.08em] text-espresso-600">
                        <tr>
                            <th className="px-5 py-3 font-bold">Order</th>
                            <th className="px-5 py-3 font-bold">Date</th>
                            <th className="px-5 py-3 font-bold">Customer</th>
                            <th className="px-5 py-3 font-bold">County</th>
                            <th className="px-5 py-3 font-bold">Items</th>
                            <th className="px-5 py-3 font-bold">Total</th>
                            <th className="px-5 py-3 font-bold">Status</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-espresso-900/10">
                        {!orders ? (
                            <tr><td colSpan={7} className="px-5 py-8 text-espresso-600">Loading…</td></tr>
                        ) : orders.length === 0 ? (
                            <tr><td colSpan={7} className="px-5 py-8 text-espresso-600">No orders here yet.</td></tr>
                        ) : (
                            orders.map((o) => (
                                <tr key={o.reference} className="hover:bg-white">
                                    <td className="px-5 py-3 font-bold"><Link href={`/admin/orders/${o.reference}`} className="text-espresso-900 hover:underline">{o.reference}</Link></td>
                                    <td className="px-5 py-3 text-espresso-700">{new Date(o.createdAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                                    <td className="px-5 py-3 text-espresso-900">{o.name}</td>
                                    <td className="px-5 py-3 text-espresso-700">{o.county}</td>
                                    <td className="px-5 py-3 text-espresso-700">{o.itemCount}</td>
                                    <td className="px-5 py-3 font-bold text-espresso-900">{formatKES(o.total)}</td>
                                    <td className="px-5 py-3"><span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${ORDER_STATUS_STYLE[o.status]}`}>{ORDER_STATUS_LABEL[o.status]}</span></td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default function AdminOrdersPage() {
    return (
        <Suspense>
            <OrdersList />
        </Suspense>
    );
}
