'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { ChevronLeft, Phone, MessageCircle } from 'lucide-react';
import { adminFetch, ORDER_STATUS_LABEL, ORDER_STATUS_STYLE } from '@/lib/adminApi';
import { formatKES } from '@/lib/format';
import LoaderDark from '@/components/ui/loaders/LoaderDark';

type AdminOrder = {
    reference: string;
    status: string;
    paymentStatus: string;
    firstName: string;
    lastName: string;
    phone: string;
    email?: string | null;
    address: string;
    town: string;
    county: string;
    subtotal: number;
    deliveryFee: number;
    total: number;
    createdAt: string;
    items: { id: string; productName: string; productSlug: string; colour: string; size: string; unitPrice: number; quantity: number; imageUrl?: string | null }[];
    payments: { id: string; phone: string; amount: number; status: string; mpesaReceipt?: string | null; createdAt: string }[];
    nextStatuses: string[];
};

const ACTION_LABEL: Record<string, string> = { SHIPPED: 'Mark as shipped', DELIVERED: 'Mark as delivered', CANCELLED: 'Cancel order' };

// 0712345678 → 254712345678 for WhatsApp links
const waNumber = (phone: string) => phone.replace(/\D/g, '').replace(/^0/, '254');

export default function AdminOrderPage({ params }: { params: { reference: string } }) {
    const [order, setOrder] = useState<AdminOrder | null>(null);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState('');
    const [confirmCancel, setConfirmCancel] = useState(false);

    useEffect(() => {
        adminFetch<{ order: AdminOrder }>(`/api/admin/orders/${params.reference}`)
            .then((d) => setOrder(d.order))
            .catch((e) => setError(e.message));
    }, [params.reference]);

    async function setStatus(status: string) {
        if (status === 'CANCELLED' && !confirmCancel) return setConfirmCancel(true);
        setBusy(status);
        try {
            const d = await adminFetch<{ order: AdminOrder }>(`/api/admin/orders/${params.reference}`, { method: 'PATCH', body: { status } });
            setOrder(d.order);
            toast.success(`Order ${ORDER_STATUS_LABEL[status].toLowerCase()}`);
        } catch (e: any) {
            toast.error(e.message);
        } finally {
            setBusy('');
            setConfirmCancel(false);
        }
    }

    if (error) return <p className="text-sm text-red-600">{error}</p>;
    if (!order) return <LoaderDark />;

    return (
        <div className="max-w-5xl">
            <Link href="/admin/orders" className="inline-flex items-center gap-1 text-xs text-espresso-600 hover:text-espresso-900">
                <ChevronLeft className="h-3.5 w-3.5" /> All orders
            </Link>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="font-wide text-3xl text-espresso-900">{order.reference}</h1>
                    <p className="mt-1 text-sm text-espresso-600">{new Date(order.createdAt).toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short' })}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-sm font-bold ${ORDER_STATUS_STYLE[order.status]}`}>{ORDER_STATUS_LABEL[order.status]}</span>
            </div>

            {order.nextStatuses.length > 0 && (
                <div className="mt-6 flex flex-wrap gap-3">
                    {order.nextStatuses.map((s) => (
                        <button
                            key={s}
                            onClick={() => setStatus(s)}
                            onBlur={() => s === 'CANCELLED' && setConfirmCancel(false)}
                            disabled={!!busy}
                            className={`btn ${s === 'CANCELLED' ? (confirmCancel ? 'bg-red-600 text-white' : 'btn-outline text-red-700') : 'btn-dark'}`}
                        >
                            {busy === s ? 'Saving…' : s === 'CANCELLED' && confirmCancel ? 'Tap again to cancel' : ACTION_LABEL[s]}
                        </button>
                    ))}
                </div>
            )}
            {order.status === 'PAID' && <p className="mt-2 text-xs text-espresso-600">Cancelling now puts the items back in stock.</p>}

            <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_320px]">
                <section className="rounded-3xl bg-cream p-6 shadow-sm">
                    <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-espresso-900">Items to pack</h2>
                    <ul className="mt-4 divide-y divide-espresso-900/10">
                        {order.items.map((i) => (
                            <li key={i.id} className="flex gap-4 py-4">
                                <span className="h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-oat-100">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    {i.imageUrl && <img src={i.imageUrl} alt="" className="h-full w-full object-cover" />}
                                </span>
                                <div className="flex flex-1 justify-between gap-3">
                                    <div>
                                        <p className="text-sm font-bold text-espresso-900">{i.productName}</p>
                                        <p className="mt-0.5 text-sm text-espresso-700">{i.colour} · size <strong>{i.size}</strong> · qty <strong>{i.quantity}</strong></p>
                                    </div>
                                    <p className="text-sm text-espresso-900">{formatKES(i.unitPrice * i.quantity)}</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                    <dl className="mt-2 space-y-2 border-t border-espresso-900/10 pt-4 text-sm">
                        <div className="flex justify-between text-espresso-700"><dt>Subtotal</dt><dd>{formatKES(order.subtotal)}</dd></div>
                        <div className="flex justify-between text-espresso-700"><dt>Delivery</dt><dd>{order.deliveryFee ? formatKES(order.deliveryFee) : 'Free'}</dd></div>
                        <div className="flex justify-between text-base font-bold text-espresso-900"><dt>Total</dt><dd>{formatKES(order.total)}</dd></div>
                    </dl>
                </section>

                <aside className="space-y-6">
                    <section className="rounded-3xl bg-cream p-6 shadow-sm">
                        <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-espresso-900">Deliver to</h2>
                        <address className="mt-3 text-sm not-italic leading-relaxed text-espresso-800">
                            <strong className="text-espresso-900">{order.firstName} {order.lastName}</strong><br />
                            {order.address}<br />
                            {order.town}, {order.county}
                            {order.email && <><br />{order.email}</>}
                        </address>
                        <div className="mt-4 flex flex-wrap gap-2">
                            <a href={`tel:${order.phone}`} className="btn btn-outline btn-sm"><Phone className="h-3.5 w-3.5" /> {order.phone}</a>
                            <a href={`https://wa.me/${waNumber(order.phone)}`} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
                                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                            </a>
                        </div>
                    </section>
                    <section className="rounded-3xl bg-cream p-6 shadow-sm">
                        <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-espresso-900">Payment</h2>
                        <p className="mt-3 text-sm text-espresso-800">
                            M-Pesa · <strong className="text-espresso-900">{order.paymentStatus === 'PAID' ? 'Paid' : order.paymentStatus === 'FAILED' ? 'Failed' : 'Pending'}</strong>
                        </p>
                        {order.payments.length === 0 ? (
                            <p className="mt-1 text-xs text-espresso-600">Demo checkout: no M-Pesa record yet (added in the M-Pesa step).</p>
                        ) : (
                            <ul className="mt-2 space-y-1 text-xs text-espresso-700">
                                {order.payments.map((p) => (
                                    <li key={p.id}>{p.mpesaReceipt ?? 'No receipt'} · {formatKES(p.amount)} · {p.status.toLowerCase()} · {p.phone}</li>
                                ))}
                            </ul>
                        )}
                    </section>
                </aside>
            </div>
        </div>
    );
}
