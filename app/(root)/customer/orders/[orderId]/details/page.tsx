'use client';

import { sizeLabel } from '@/lib/sizes';
import { useEffect, useState } from 'react';
import Image from '@/components/ui/ProductImage';
import Link from 'next/link';
import { ChevronLeft, MessageCircle } from 'lucide-react';
import { getOrderDetails } from '@/services/order';
import { formatKES } from '@/lib/format';
import { siteConfig } from '@/lib/site';
import SignInPrompt from '@/components/account/SignInPrompt';
import { StatusPill, ProgressTracker } from '@/components/account/OrderStatus';

function DetailsSkeleton() {
  return (
    <div className="mt-8 animate-pulse space-y-6">
      <div className="h-10 w-64 rounded bg-oat-100" />
      <div className="h-24 w-full rounded-3xl bg-oat-100" />
      <div className="h-48 w-full rounded-3xl bg-oat-100" />
    </div>
  );
}

const fmtDate = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

export default function OrderDetailsPage({ params: { orderId } }: { params: { orderId: string } }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [signedOut, setSignedOut] = useState(false);

  useEffect(() => {
    getOrderDetails(orderId)
      .then((res) => setOrder(res.orders))
      .catch((err) => {
        if (err?.response?.status === 401) setSignedOut(true);
        else setError(err?.response?.data?.message ?? 'Failed to load this order');
      })
      .finally(() => setLoading(false));
  }, [orderId]);

  const back = (
    <Link href="/customer/orders" className="inline-flex items-center gap-1 text-xs text-espresso-600 hover:text-espresso-900">
      <ChevronLeft className="h-3.5 w-3.5" /> Back to orders
    </Link>
  );

  if (loading) return <div className="mx-auto max-w-5xl px-4 pb-20 pt-10 sm:px-6 lg:pt-14">{back}<DetailsSkeleton /></div>;
  if (signedOut) return <div className="mx-auto max-w-5xl px-4 pb-20 pt-10 sm:px-6 lg:pt-14">{back}<SignInPrompt title="Sign in to see this order" text="Your orders are kept with your account." /></div>;
  if (error || !order) {
    return (
      <div className="mx-auto max-w-5xl px-4 pb-20 pt-10 sm:px-6 lg:pt-14">
        {back}
        <div className="mt-10 rounded-3xl bg-oat-100 px-6 py-16 text-center text-sm text-espresso-700">{error ?? 'Order not found'}</div>
      </div>
    );
  }

  const ref = order.paymentReference || order._id;
  const placedOn = new Date(order.createdAt);
  const itemsSubtotal = order.items.reduce((sum, item) => sum + (item.subtotal || 0), 0);
  const o = order as Order & { deliveryFee?: number | null; deliveryPaid?: boolean };
  const receipt = (order.paymentId as { receipt?: string | null } | null)?.receipt;
  const paymentMethod = (order.paymentId as { paymentMethod?: string } | null)?.paymentMethod ?? 'M-Pesa';
  const a = order.shippingAddress;

  return (
    <div className="mx-auto max-w-5xl px-4 pb-20 pt-10 sm:px-6 lg:pt-14">
      {back}

      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Placed {fmtDate(placedOn)}</p>
          <h1 className="mt-2 font-wide text-3xl text-espresso-900 sm:text-4xl">Order {ref}</h1>
        </div>
        <StatusPill status={order.orderStatus} />
      </div>

      <section className="mt-8 rounded-3xl bg-oat-100 px-5 py-6 sm:px-8">
        <ProgressTracker status={order.orderStatus} />
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        {/* Items */}
        <section className="rounded-3xl border border-espresso-900/10 p-5 sm:p-6">
          <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-espresso-900">
            {order.items.length} {order.items.length === 1 ? 'item' : 'items'}
          </h2>
          <ul className="mt-4 divide-y divide-espresso-900/10">
            {order.items.map((item, i) => (
              <li key={i} className="flex gap-4 py-4">
                <Link href={`/products/${item.product?.slug}`} className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-oat-100">
                  {item.product?.images?.[0] && <Image src={item.product.images[0]} alt={item.product.name} fill sizes="80px" className="object-cover" />}
                </Link>
                <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:justify-between sm:gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold leading-snug text-espresso-900">{item.product?.name}</p>
                    <p className="mt-0.5 text-xs text-espresso-600">{item.color} · {sizeLabel(item.size)} · Qty {item.quantity}</p>
                  </div>
                  <p className="shrink-0 text-sm font-bold text-espresso-900 sm:font-normal">{formatKES(item.subtotal)}</p>
                </div>
              </li>
            ))}
          </ul>
          <dl className="mt-2 space-y-2 border-t border-espresso-900/10 pt-4 text-sm">
            <div className="flex justify-between text-espresso-700"><dt>Subtotal</dt><dd className="text-espresso-900">{formatKES(itemsSubtotal)}</dd></div>
            <div className="flex justify-between pt-2 text-base font-bold text-espresso-900"><dt>Paid with M-Pesa</dt><dd>{formatKES(order.totalAmount)}</dd></div>
            {receipt && <div className="flex justify-between text-xs text-espresso-600"><dt>M-Pesa receipt</dt><dd>{receipt}</dd></div>}
            <div className="flex justify-between text-espresso-700">
              <dt>Delivery</dt>
              <dd className="text-espresso-900">
                {o.deliveryFee === 0 ? 'Free' : o.deliveryFee == null ? 'We will contact you' : `${formatKES(o.deliveryFee)} · ${o.deliveryPaid ? 'paid' : 'pay to our till'}`}
              </dd>
            </div>
          </dl>
        </section>

        <aside className="space-y-6">
          <section className="rounded-3xl bg-oat-100 p-6">
            <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-espresso-900">Delivering to</h2>
            <address className="mt-3 text-sm not-italic leading-relaxed text-espresso-800">
              <strong className="text-espresso-900">{a.firstName} {a.lastName}</strong><br />
              {a.address}<br />
              {a.city}, {a.state}<br />
              {a.phoneNumber}
            </address>
          </section>
          <section className="rounded-3xl bg-oat-100 p-6">
            <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-espresso-900">Payment</h2>
            <p className="mt-3 text-sm text-espresso-800">{paymentMethod} · <span className="font-bold text-espresso-900">{order.paymentStatus}</span></p>
          </section>
          <a
            href={`https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(`Hi Matchella! About my order ${ref}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline w-full"
          >
            <MessageCircle className="h-4 w-4" /> Help with this order
          </a>
        </aside>
      </div>
    </div>
  );
}
