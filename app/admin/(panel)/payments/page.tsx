'use client';

import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { adminFetch } from '@/lib/adminApi';
import LoaderDark from '@/components/ui/loaders/LoaderDark';

type TestStatus = { status: 'PENDING' | 'PAID' | 'FAILED'; receipt?: string | null; message: string; amount: number; phone: string };

export default function AdminPaymentsPage() {
    const [mode, setMode] = useState<'live' | 'simulated' | null>(null);
    const [modeError, setModeError] = useState('');
    const [phone, setPhone] = useState('');
    const [amount, setAmount] = useState('1');
    const [confirming, setConfirming] = useState(false);
    const [sending, setSending] = useState(false);
    const [result, setResult] = useState<TestStatus | null>(null);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        adminFetch<{ mode: 'live' | 'simulated' }>('/api/admin/payments/test')
            .then((d) => setMode(d.mode))
            .catch((e) => setModeError(e.message));
        return () => {
            if (timer.current) clearTimeout(timer.current);
        };
    }, []);

    function follow(id: string) {
        timer.current = setTimeout(async () => {
            try {
                const s = await adminFetch<TestStatus>(`/api/admin/payments/test/${id}`);
                setResult(s);
                if (s.status === 'PENDING') follow(id);
            } catch {
                follow(id);
            }
        }, 3000);
    }

    async function send(e: React.FormEvent) {
        e.preventDefault();
        if (mode === 'live' && !confirming) return setConfirming(true);
        setSending(true);
        setResult(null);
        try {
            const d = await adminFetch<{ id: string }>('/api/admin/payments/test', { method: 'POST', body: { phone, amount: Number(amount) } });
            setResult({ status: 'PENDING', message: 'Prompt sent. Enter the PIN on the phone…', amount: Number(amount), phone });
            follow(d.id);
        } catch (err: any) {
            toast.error(err.message);
        } finally {
            setSending(false);
            setConfirming(false);
        }
    }

    return (
        <div className="max-w-2xl">
            <h1 className="font-wide text-3xl text-espresso-900">Payments</h1>

            <section className="mt-8 rounded-3xl bg-cream p-6 shadow-sm">
                <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-espresso-900">M-Pesa status</h2>
                {modeError ? (
                    <p className="mt-3 text-sm text-red-600">{modeError}</p>
                ) : !mode ? (
                    <LoaderDark />
                ) : mode === 'live' ? (
                    <p className="mt-3 text-sm text-espresso-800">
                        <span className="mr-2 inline-block h-2 w-2 rounded-full bg-green-600" />
                        <strong>Live.</strong> Customers pay real money into your till.
                    </p>
                ) : (
                    <p className="mt-3 text-sm text-espresso-800">
                        <span className="mr-2 inline-block h-2 w-2 rounded-full bg-amber-500" />
                        <strong>Simulated</strong> (M-Pesa keys not set in <code>.env</code>). No money moves. Numbers ending in 0 act as
                        &ldquo;cancelled&rdquo;, ending in 9 as &ldquo;wrong PIN&rdquo;; others succeed.
                    </p>
                )}
            </section>

            <section className="mt-6 rounded-3xl bg-cream p-6 shadow-sm">
                <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-espresso-900">Test payment</h2>
                <p className="mt-2 text-sm text-espresso-700">
                    Sends a small payment prompt (KES 1–100) to a phone, to check M-Pesa works. It goes into your till like any payment, so check it
                    also shows up in AgentX. It isn&apos;t linked to any order.
                </p>
                <form onSubmit={send} className="mt-5 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
                        <label className="block">
                            <span className="mb-2 block text-xs font-bold text-espresso-900">M-Pesa number</span>
                            <input
                                type="tel"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                placeholder="0712 345 678"
                                className="h-11 w-full rounded-xl border border-espresso-900/15 bg-white px-3 text-sm focus:border-espresso-900 focus:outline-none"
                            />
                        </label>
                        <label className="block">
                            <span className="mb-2 block text-xs font-bold text-espresso-900">Amount (KES)</span>
                            <input
                                inputMode="numeric"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ''))}
                                className="h-11 w-full rounded-xl border border-espresso-900/15 bg-white px-3 text-sm focus:border-espresso-900 focus:outline-none"
                            />
                        </label>
                    </div>
                    <button disabled={sending || !mode || !phone} className={`btn ${confirming ? 'bg-red-600 text-white' : 'btn-butter'}`}>
                        {sending ? 'Sending…' : confirming ? `Tap again: send a REAL KES ${amount || 0} prompt` : 'Send test prompt'}
                    </button>
                </form>

                {result && (
                    <div
                        className={`mt-5 rounded-xl px-4 py-3 text-sm ${
                            result.status === 'PAID' ? 'bg-green-50 text-green-900' : result.status === 'FAILED' ? 'bg-red-50 text-red-900' : 'bg-oat-100 text-espresso-900'
                        }`}
                    >
                        <p className="font-bold">{result.status === 'PAID' ? 'Payment received' : result.status === 'FAILED' ? 'Not completed' : 'Waiting…'}</p>
                        <p className="mt-1">{result.message}</p>
                        {result.receipt && <p className="mt-1">Receipt: <strong>{result.receipt}</strong></p>}
                    </div>
                )}
            </section>
        </div>
    );
}
