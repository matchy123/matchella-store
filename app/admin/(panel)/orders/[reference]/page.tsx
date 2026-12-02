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
    deliveryFee: number | null;
    deliveryPaid: boolean;
    adminNote?: string | null;
    reservedUntil?: string | null;
    total: number;
    createdAt: string;
    items: { id: string; productName: string; productSlug: string; colour: string; size: string; unitPrice: number; quantity: number; imageUrl?: string | null }[];
    payments: { id: string; phone: string; amount: number; status: string; mpesaReceipt?: string | null; resultDesc?: string | null; createdAt: string }[];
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
    const [feeInput, setFeeInput] = useState('');

    useEffect(() => {
        adminFetch<{ order: AdminOrder }>(`/api/admin/orders/${params.reference}`)
            .then((d) => {
                setOrder(d.order);
                setFeeInput(d.order.deliveryFee == null ? '' : String(d.order.deliveryFee));
            })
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

    async function saveDelivery(body: { deliveryFee?: number | string | null; deliveryPaid?: boolean }) {
        setBusy('delivery');
        try {
            const d = await adminFetch<{ order: AdminOrder }>(`/api/admin/orders/${params.reference}`, { method: 'PATCH', body });
            setOrder(d.order);
            setFeeInput(d.order.deliveryFee == null ? '' : String(d.order.deliveryFee));
            toast.success('Delivery saved');
        } catch (e: any) {
            toast.error(e.message);
        } finally {
            setBusy('');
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
                            className={`btn ${s === 'CANCELLED' ? (confirmCancel ? 'bg-red-600 text-white' : 'btn-outline text-red-700') : 'btn-butter'}`}
                        >
                            {busy === s ? 'Saving…' : s === 'CANCELLED' && confirmCancel ? 'Tap again to cancel' : ACTION_LABEL[s]}
                        </button>
                    ))}
                </div>
            )}
            {order.status === 'PAID' && <p className="mt-2 text-xs text-espresso-600">Cancelling now puts the items back in stock. Refunds are done by you from the till.</p>}
            {order.status === 'AWAITING_PAYMENT' && (
                <p className="mt-2 text-xs text-espresso-600">
                    Customer is paying now. Items are held{order.reservedUntil ? ` until ${new Date(order.reservedUntil).toLocaleTimeString('en-GB', { timeStyle: 'short' })}` : ''}, then released automatically.
                </p>
            )}
            {order.adminNote && <p className="mt-4 rounded-xl bg-butter-200 px-4 py-3 text-sm text-espresso-900"><strong>Note:</strong> {order.adminNote}</p>}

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
                        <div className="flex justify-between text-base font-bold text-espresso-900"><dt>Paid at checkout</dt><dd>{formatKES(order.total)}</dd></div>
                        <div className="flex justify-between text-espresso-700"><dt>Delivery (paid separately)</dt><dd>{order.deliveryFee === 0 ? 'Free' : order.deliveryFee == null ? 'Not set yet' : `${formatKES(order.deliveryFee)} · ${order.deliveryPaid ? 'paid' : 'not paid'}`}</dd></div>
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
                        <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-espresso-900">Delivery cost</h2>
                        <p className="mt-2 text-xs text-espresso-600">Agree the cost with the customer, save it here, then tick when they have paid it to the till.</p>
                        <form
                            className="mt-3 flex gap-2"
                            onSubmit={(e) => {
                                e.preventDefault();
                                saveDelivery({ deliveryFee: feeInput.trim() === '' ? null : feeInput });
                            }}
                        >
                            <input
                                inputMode="numeric"
                                value={feeInput}
                                onChange={(e) => setFeeInput(e.target.value.replace(/[^0-9]/g, ''))}
                                placeholder="KES"
                                aria-label="Delivery cost in KES"
                                className="h-10 w-full rounded-xl border border-espresso-900/15 bg-white px-3 text-sm focus:border-espresso-900 focus:outline-none"
                            />
                            <button disabled={busy === 'delivery'} className="btn btn-butter btn-sm shrink-0">Save</button>
                        </form>
                        <label className="mt-3 flex items-center gap-2 text-sm text-espresso-800">
                            <input type="checkbox" checked={order.deliveryPaid} disabled={busy === 'delivery' || !order.deliveryFee} onChange={(e) => saveDelivery({ deliveryPaid: e.target.checked })} />
                            Delivery paid to the till
                        </label>
                    </section>
                    <section className="rounded-3xl bg-cream p-6 shadow-sm">
                        <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-espresso-900">Payment</h2>
                        <p className="mt-3 text-sm text-espresso-800">
                            M-Pesa · <strong className="text-espresso-900">{order.paymentStatus === 'PAID' ? 'Paid' : order.paymentStatus === 'FAILED' ? 'Failed' : 'Pending'}</strong>
                        </p>
                        {order.payments.length === 0 ? (
                            <p className="mt-1 text-xs text-espresso-600">No M-Pesa attempts recorded.</p>
                        ) : (
                            <ul className="mt-2 space-y-1 text-xs text-espresso-700">
                                {order.payments.map((p) => (
                                    <li key={p.id}>
                                        <strong className="text-espresso-900">{p.mpesaReceipt ?? 'No receipt'}</strong> · {formatKES(p.amount)} · {p.status.toLowerCase()} · {p.phone}
                                        {p.status === 'FAILED' && p.resultDesc && <span className="block text-espresso-500">{p.resultDesc}</span>}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </aside>
            </div>
        </div>
    );
}
