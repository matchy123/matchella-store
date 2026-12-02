import React from 'react';
import { Check } from 'lucide-react';

const STATUS_STYLES: Record<string, string> = {
    Processing: 'bg-butter-200 text-espresso-900',
    Shipped: 'bg-[#DCEAF5] text-[#1F4E79]',
    Delivered: 'bg-[#E6EFDD] text-[#3F6630]',
    Cancelled: 'bg-red-50 text-red-700',
    Failed: 'bg-red-50 text-red-700',
};

export function StatusPill({ status }: { status: string }) {
    return (
        <span className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-[11px] font-bold ${STATUS_STYLES[status] ?? 'bg-oat-200 text-espresso-800'}`}>
            {status}
        </span>
    );
}

const STEPS = ['Processing', 'Shipped', 'Delivered'] as const;
const STEP_LABEL: Record<string, string> = { Processing: 'Order placed', Shipped: 'On the way', Delivered: 'Delivered' };

export function ProgressTracker({ status }: { status: string }) {
    if (status === 'Cancelled' || status === 'Failed') {
        return <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">This order was {status.toLowerCase()}.</div>;
    }
    const active = Math.max(0, STEPS.indexOf(status as (typeof STEPS)[number]));
    return (
        <div className="flex items-start">
            {STEPS.map((step, i) => {
                const done = i <= active;
                return (
                    <React.Fragment key={step}>
                        <div className="flex w-20 flex-col items-center text-center">
                            <span className={`flex h-8 w-8 items-center justify-center rounded-full ${done ? 'bg-espresso-900 text-cream' : 'bg-oat-200 text-espresso-400'}`}>
                                {done ? <Check className="h-4 w-4" /> : <span className="text-xs font-bold">{i + 1}</span>}
                            </span>
                            <span className={`mt-2 text-[11px] font-bold ${done ? 'text-espresso-900' : 'text-espresso-400'}`}>{STEP_LABEL[step]}</span>
                        </div>
                        {i < STEPS.length - 1 && <div className={`mt-4 h-0.5 flex-1 rounded-full ${i < active ? 'bg-espresso-900' : 'bg-oat-200'}`} />}
                    </React.Fragment>
                );
            })}
        </div>
    );
}
