'use client';

import { useState, useEffect } from 'react';
import Image from '@/components/ui/ProductImage';
import Link from 'next/link';
import { Package, ChevronRight } from 'lucide-react';
import { getUserOrders } from '@/services/order';
import { formatKES } from '@/lib/format';
import SectionHeading from '@/components/home/SectionHeading';
import AccountNav from '@/components/account/AccountNav';
import SignInPrompt from '@/components/account/SignInPrompt';
import { StatusPill } from '@/components/account/OrderStatus';

function OrderCardSkeleton() {
  return (
    <div className="animate-pulse rounded-3xl bg-oat-100 p-6">
      <div className="flex items-center justify-between">
        <div className="h-3 w-32 rounded bg-oat-200" />
        <div className="h-6 w-24 rounded-full bg-oat-200" />
      </div>
      <div className="mt-6 flex gap-3">
        <div className="h-20 w-16 rounded-xl bg-oat-200" />
        <div className="h-20 w-16 rounded-xl bg-oat-200" />
      </div>
    </div>
  );
}

function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [signedOut, setSignedOut] = useState(false);

  useEffect(() => {
    getUserOrders()
      .then((res) => setOrders(res.orders ?? []))
      .catch((err) => {
        if (err?.response?.status === 401) setSignedOut(true);
        else if (err?.response?.status !== 404) setError(err?.response?.data?.message ?? 'Failed to load your orders');
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 lg:px-10 lg:pt-14">
      <SectionHeading
        as="h1"
        eyebrow={!loading && orders.length ? `${orders.length} ${orders.length === 1 ? 'order' : 'orders'}` : 'Order history'}
        title="Your"
        accent="orders."
      />
      <AccountNav />

      {signedOut ? (
        <SignInPrompt title="Sign in to see your orders" text="Track deliveries and see everything you've ordered from Matchella." />
      ) : (
        <div className="mt-10 max-w-3xl space-y-4">
          {loading ? (
            <>
              <OrderCardSkeleton />
              <OrderCardSkeleton />
            </>
          ) : error ? (
            <p className="text-sm text-espresso-700">{error}</p>
          ) : orders.length === 0 ? (
            <div className="rounded-3xl bg-oat-100 px-6 py-20 text-center">
              <Package strokeWidth={1.25} className="mx-auto h-10 w-10 text-espresso-500" />
              <h2 className="mt-5 font-display text-3xl text-espresso-900">No orders yet</h2>
              <p className="mt-2 text-sm text-espresso-600">When you place an order, you can track it here.</p>
              <Link href="/products" className="btn btn-butter mt-7">Shop pajamas</Link>
            </div>
          ) : (
            orders.map((order) => {
              const itemCount = order.items.reduce((sum, item) => sum + (item.quantity || 1), 0);
              const thumbs = order.items.slice(0, 4);
              const extra = order.items.length - thumbs.length;
              return (
                <Link
                  key={order._id}
                  href={`/customer/orders/${order._id}/details`}
                  className="group block rounded-3xl bg-oat-100 p-5 transition-colors hover:bg-oat-200 sm:p-6"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-espresso-900">{order.paymentReference || order._id}</p>
                      <p className="mt-0.5 text-xs text-espresso-600">
                        {new Date(order.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    </div>
                    <StatusPill status={order.orderStatus} />
                  </div>
                  <div className="mt-5 flex items-end justify-between gap-4">
                    <div className="flex gap-2">
                      {thumbs.map((item, i) => (
                        <div key={i} className="relative h-20 w-16 overflow-hidden rounded-xl bg-cream">
                          {item.product?.images?.[0] && (
                            <Image src={item.product.images[0]} alt={item.product.name} fill sizes="64px" className="object-cover" />
                          )}
                        </div>
                      ))}
                      {extra > 0 && (
                        <div className="flex h-20 w-16 items-center justify-center rounded-xl bg-cream text-xs font-bold text-espresso-700">+{extra}</div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-right">
                      <div>
                        <p className="text-xs text-espresso-600">{itemCount} {itemCount === 1 ? 'item' : 'items'}</p>
                        <p className="text-sm font-bold text-espresso-900">{formatKES(order.totalAmount)}</p>
                      </div>
                      <ChevronRight className="h-4 w-4 text-espresso-500 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </div>
                </Link>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

export default OrdersPage;
