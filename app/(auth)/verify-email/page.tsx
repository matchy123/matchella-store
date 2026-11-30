'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import CodeInput from '@/components/forms/CodeInput';
import Loader from '@/components/ui/loaders/Loader';
import axiosInstance from '@/lib/axiosInstance';
import { getMe } from '@/services/order';

export default function VerifyEmailPage() {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [code, setCode] = useState('');
    const [loading, setLoading] = useState(false);
    const [cooldown, setCooldown] = useState(60);

    useEffect(() => {
        getMe()
            .then(({ user }) => {
                if (user.emailVerified) router.replace('/customer');
                else setEmail(user.email);
            })
            .catch(() => router.replace('/sign-in'));
    }, [router]);

    useEffect(() => {
        if (cooldown <= 0) return;
        const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
        return () => clearTimeout(t);
    }, [cooldown]);

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();
        setLoading(true);
        try {
            const { data } = await axiosInstance.post('/auth/verify-email', { code });
            toast.success(data.message);
            router.push('/customer');
        } catch (err: any) {
            toast.error(err?.response?.data?.message || 'Something went wrong');
        } finally {
            setLoading(false);
        }
    }

    async function resend() {
        try {
            const { data } = await axiosInstance.post('/auth/verify-email/resend');
            toast.success(data.message);
            setCooldown(60);
        } catch (err: any) {
            toast.error(err?.response?.data?.message || 'Could not send a new code');
        }
    }

    return (
        <form onSubmit={onSubmit}>
            <p className="eyebrow">One last step</p>
            <h1 className="mt-2 font-display text-4xl text-espresso-900">Confirm your email</h1>
            <p className="mt-2 text-sm text-espresso-600">
                We sent a 6-digit code to <strong className="text-espresso-900">{email || 'your email'}</strong>. Enter it below. It expires in 15 minutes.
            </p>
            <label htmlFor="code" className="mb-2 mt-8 block text-xs font-bold text-espresso-900">Code</label>
            <CodeInput value={code} onChange={setCode} />
            <button type="submit" disabled={loading || code.length !== 6} className="btn btn-butter mt-6 h-12 w-full">
                {loading ? <Loader /> : 'Confirm email'}
            </button>
            <p className="mt-5 text-center text-sm text-espresso-600">
                Didn&apos;t get it? Check spam, or{' '}
                {cooldown > 0 ? (
                    <span>resend in {cooldown}s</span>
                ) : (
                    <button type="button" onClick={resend} className="font-bold text-espresso-900 underline underline-offset-4">send a new code</button>
                )}
            </p>
            <p className="mt-3 text-center text-xs text-espresso-500">
                <Link href="/" className="underline underline-offset-4">Do this later</Link> (you can confirm from your account page)
            </p>
        </form>
    );
}
