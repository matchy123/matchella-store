// Small helper the admin pages use to call /api/admin/* (sends you to sign-in if the session ended)
export async function adminFetch<T = any>(url: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
    const res = await fetch(url, {
        method: options.method ?? 'GET',
        headers: options.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        cache: 'no-store',
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && typeof window !== 'undefined' && !url.endsWith('/login')) {
        window.location.href = '/admin/login';
    }
    if (!res.ok) throw new Error(data?.message || 'Something went wrong');
    return data as T;
}

export const ORDER_STATUS_LABEL: Record<string, string> = {
    AWAITING_PAYMENT: 'Awaiting payment',
    PAID: 'To ship',
    SHIPPED: 'Shipped',
    DELIVERED: 'Delivered',
    CANCELLED: 'Cancelled',
};

export const ORDER_STATUS_STYLE: Record<string, string> = {
    AWAITING_PAYMENT: 'bg-oat-200 text-espresso-800',
    PAID: 'bg-butter-200 text-espresso-900',
    SHIPPED: 'bg-[#DCEAF5] text-[#1F4E79]',
    DELIVERED: 'bg-[#E6EFDD] text-[#3F6630]',
    CANCELLED: 'bg-red-50 text-red-700',
};
