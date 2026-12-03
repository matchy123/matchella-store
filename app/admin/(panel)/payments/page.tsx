'use client';

import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { adminFetch } from '@/lib/adminApi';
import LoaderDark from '@/components/ui/loaders/LoaderDark';

type TestPayment = {
    id: string;
    status: 'PENDING' | 'PAID' | 'FAILED';
    receipt?: string | null;
    message: string;
    resultCode?: number | null;
    resultDesc?: string | null;
    amount: number;
    phone: string;
    createdAt?: string;
    callbackReceived?: boolean;
    paidAmount?: number | null;
    payerPhone?: string | null;
    transactionDate?: string | null;
};
type Setup = { mode: 'live' | 'simulated'; callbackOrigin: string; callbackReachable: boolean; recent: TestPayment[] };

// Daraja's 20261203143005 → "3 Dec 2026, 14:30:05"
function darajaTime(v?: string | null) {
    const m = v?.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/);
    if (!m) return v ?? '';
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${Number(m[3])} ${months[Number(m[2]) - 1]} ${m[1]}, ${m[4]}:${m[5]}:${m[6]}`;
}

function Details({ p }: { p: TestPayment }) {
    const rows: [string, React.ReactNode][] = [
        ['Prompt sent to', p.phone],
        ['Amount asked', `KES ${p.amount}`],
    ];
    if (p.receipt) rows.push(['M-Pesa receipt', <strong key="r">{p.receipt}</strong>]);
    if (p.paidAmount != null) rows.push(['Amount paid', `KES ${p.paidAmount}`]);
    if (p.payerPhone) rows.push(['Paid from', p.payerPhone]);
    if (p.transactionDate) rows.push(['Paid at', darajaTime(p.transactionDate)]);
    if (p.resultCode != null) rows.push(['Safaricom result', `${p.resultCode}${p.resultDesc ? ` · ${p.resultDesc}` : ''}`]);
    if (p.status !== 'PENDING') rows.push(['Reported by', p.callbackReceived ? "Safaricom's callback" : 'Status check (no callback received)']);
    return (
        <dl className="mt-3 grid grid-cols-[140px_1fr] gap-x-3 gap-y-1 text-xs">
            {rows.map(([k, v]) => (
                <div key={k} className="contents">
                    <dt className="opacity-70">{k}</dt>
                    <dd className="break-all">{v}</dd>
                </div>
            ))}
        </dl>
    );
}

export default function AdminPaymentsPage() {
    const [setup, setSetup] = useState<Setup | null>(null);
    const [setupError, setSetupError] = useState('');
    const [phone, setPhone] = useState('');
    const [amount, setAmount] = useState('1');
    const [confirming, setConfirming] = useState(false);
    const [sending, setSending] = useState(false);
    const [result, setResult] = useState<TestPayment | null>(null);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const mode = setup?.mode ?? null;

    function loadSetup() {
        adminFetch<Setup>('/api/admin/payments/test')
            .then(setSetup)
            .catch((e) => setSetupError(e.message));
    }

    useEffect(() => {
        loadSetup();
        return () => {
            if (timer.current) clearTimeout(timer.current);
        };
    }, []);

    // keep checking until Safaricom's answer is in, then a little longer for the callback's receipt
    function follow(id: string, extra = 0) {
        timer.current = setTimeout(async () => {
            try {
                const s = await adminFetch<TestPayment>(`/api/admin/payments/test/${id}`);
                setResult(s);
                if (s.status === 'PENDING') return follow(id);
                if (s.status === 'PAID' && !s.callbackReceived && extra < 10) return follow(id, extra + 1);
                loadSetup();
            } catch {
                follow(id, extra);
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
            setResult({ id: d.id, status: 'PENDING', message: 'Prompt sent. Enter the PIN on the phone…', amount: Number(amount), phone });
            follow(d.id);
        } catch (err: any) {
            toast.error(err.message);
        } finally {
            setSending(false);
            setConfirming(false);
        }
    }

    const tone = (s: TestPayment['status']) => (s === 'PAID' ? 'bg-green-50 text-green-900' : s === 'FAILED' ? 'bg-red-50 text-red-900' : 'bg-oat-100 text-espresso-900');

    return (
        <div className="max-w-2xl">
            <h1 className="font-wide text-3xl text-espresso-900">Payments</h1>

            <section className="mt-8 rounded-3xl bg-cream p-6 shadow-sm">
                <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-espresso-900">M-Pesa status</h2>
                {setupError ? (
                    <p className="mt-3 text-sm text-red-600">{setupError}</p>
                ) : !setup ? (
                    <LoaderDark />
                ) : (
                    <>
                        {mode === 'live' ? (
                            <p className="mt-3 text-sm text-espresso-800">
                                <span className="mr-2 inline-block h-2 w-2 rounded-full bg-green-600" />
                                <strong>Live.</strong> Prompts take real money into your till.
                            </p>
                        ) : (
                            <p className="mt-3 text-sm text-espresso-800">
                                <span className="mr-2 inline-block h-2 w-2 rounded-full bg-amber-500" />
                                <strong>Simulated</strong> (M-Pesa keys not set). No money moves. Numbers ending in 0 act as &ldquo;cancelled&rdquo;,
                                ending in 9 as &ldquo;wrong PIN&rdquo;; others succeed.
                            </p>
                        )}
                        {mode === 'live' && (
                            <p className={`mt-3 rounded-xl px-3 py-2 text-xs ${setup.callbackReachable ? 'bg-oat-100 text-espresso-800' : 'bg-amber-50 text-amber-900'}`}>
                                Results are sent to <strong>{setup.callbackOrigin}</strong>.{' '}
                                {setup.callbackReachable
                                    ? 'Receipt, amount and payer number come back from Safaricom.'
                                    : "Safaricom can't reach this address, so you'll see paid or failed, but not the receipt, payer number or time. Test on the live site for those."}
                            </p>
                        )}
                    </>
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
                    <div className={`mt-5 rounded-xl px-4 py-3 text-sm ${tone(result.status)}`}>
                        <p className="font-bold">{result.status === 'PAID' ? 'Payment received' : result.status === 'FAILED' ? 'Not completed' : 'Waiting…'}</p>
                        <p className="mt-1">{result.message}</p>
                        <Details p={result} />
                    </div>
                )}
            </section>

            {setup && setup.recent.length > 0 && (
                <section className="mt-6 rounded-3xl bg-cream p-6 shadow-sm">
                    <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-espresso-900">Recent tests</h2>
                    <ul className="mt-4 space-y-3">
                        {setup.recent.map((p) => (
                            <li key={p.id} className={`rounded-xl px-4 py-3 text-sm ${tone(p.status)}`}>
                                <p className="font-bold">
                                    {p.status === 'PAID' ? 'Paid' : p.status === 'FAILED' ? 'Not completed' : 'Waiting'} ·{' '}
                                    <span className="font-normal">{p.createdAt ? new Date(p.createdAt).toLocaleString('en-KE') : ''}</span>
                                </p>
                                {p.status === 'FAILED' && <p className="mt-1">{p.message}</p>}
                                <Details p={p} />
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </div>
    );
}
