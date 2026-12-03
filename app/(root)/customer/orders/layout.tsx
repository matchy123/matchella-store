import { redirect } from 'next/navigation';
import { paymentsEnabled } from '@/lib/features';

// Online orders only exist once M-Pesa checkout is switched on (lib/features.ts).
export default function OrdersLayout({ children }: { children: React.ReactNode }) {
    if (!paymentsEnabled) redirect('/customer');
    return children;
}
