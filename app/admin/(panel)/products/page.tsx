'use client';

import { priceLabel } from '@/lib/price';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { adminFetch } from '@/lib/adminApi';

type AdminProduct = {
    id: string;
    name: string;
    price: number;
    sizePrices?: Record<string, number> | null;
    active: boolean;
    category: { name: string };
    colours: { name: string; hex: string; images: string[]; stock: Record<string, number> }[];
};

export default function AdminProductsPage() {
    const [products, setProducts] = useState<AdminProduct[] | null>(null);
    const [error, setError] = useState('');

    useEffect(() => {
        adminFetch<{ products: AdminProduct[] }>('/api/admin/products')
            .then((d) => setProducts(d.products))
            .catch((e) => setError(e.message));
    }, []);

    return (
        <div className="max-w-6xl">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="font-wide text-3xl text-espresso-900">Products</h1>
                <Link href="/admin/products/new" className="btn btn-butter"><Plus className="h-4 w-4" /> Add product</Link>
            </div>
            {error && <p className="mt-6 text-sm text-red-600">{error}</p>}

            <div className="mt-8 overflow-x-auto rounded-3xl bg-cream shadow-sm">
                <table className="w-full min-w-[720px] text-left text-sm">
                    <thead className="border-b border-espresso-900/10 text-xs uppercase tracking-[0.08em] text-espresso-600">
                        <tr>
                            <th className="px-5 py-3 font-bold">Product</th>
                            <th className="px-5 py-3 font-bold">Category</th>
                            <th className="px-5 py-3 font-bold">Price</th>
                            <th className="px-5 py-3 font-bold">Colours</th>
                            <th className="px-5 py-3 font-bold">Stock</th>
                            <th className="px-5 py-3 font-bold">Status</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-espresso-900/10">
                        {!products ? (
                            <tr><td colSpan={6} className="px-5 py-8 text-espresso-600">Loading…</td></tr>
                        ) : products.length === 0 ? (
                            <tr><td colSpan={6} className="px-5 py-8 text-espresso-600">No products yet. Add your first one.</td></tr>
                        ) : (
                            products.map((p) => {
                                const stock = p.colours.reduce((n, c) => n + Object.values(c.stock).reduce((a, b) => a + b, 0), 0);
                                const thumb = p.colours[0]?.images[0];
                                return (
                                    <tr key={p.id} className="hover:bg-white">
                                        <td className="px-5 py-3">
                                            <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3 font-bold text-espresso-900 hover:underline">
                                                <span className="h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-oat-100">
                                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                                    {thumb && <img src={thumb} alt="" className="h-full w-full object-cover" />}
                                                </span>
                                                {p.name}
                                            </Link>
                                        </td>
                                        <td className="px-5 py-3 text-espresso-700">{p.category.name}</td>
                                        <td className="px-5 py-3 text-espresso-900">{priceLabel(p)}</td>
                                        <td className="px-5 py-3">
                                            <div className="flex gap-1">
                                                {p.colours.map((c) => (
                                                    <span key={c.name} title={c.name} className="h-4 w-4 rounded-full border border-espresso-900/20" style={{ backgroundColor: c.hex }} />
                                                ))}
                                            </div>
                                        </td>
                                        <td className={`px-5 py-3 font-bold ${stock === 0 ? 'text-red-600' : 'text-espresso-900'}`}>{stock === 0 ? 'Sold out' : stock}</td>
                                        <td className="px-5 py-3">
                                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${p.active ? 'bg-[#E6EFDD] text-[#3F6630]' : 'bg-oat-200 text-espresso-700'}`}>
                                                {p.active ? 'In shop' : 'Hidden'}
                                            </span>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
