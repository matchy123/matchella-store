'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import Loader from '@/components/ui/loaders/Loader';
import axiosInstance from '@/lib/axiosInstance';

export default function ForgotPasswordPage() {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();
        setLoading(true);
        try {
            const { data } = await axiosInstance.post('/auth/forgot-password', { email });
            toast.success(data.message);
            router.push(`/reset-password?email=${encodeURIComponent(email.trim())}`);
        } catch (err: any) {
            toast.error(err?.response?.data?.message || 'Something went wrong');
        } finally {
            setLoading(false);
        }
    }

    return (
        <form onSubmit={onSubmit}>
            <p className="eyebrow">Forgot password</p>
            <h1 className="mt-2 font-display text-4xl text-espresso-900">Reset your password</h1>
            <p className="mt-2 text-sm text-espresso-600">Enter your email and we&apos;ll send you a 6-digit code to choose a new password.</p>
            <label htmlFor="email" className="mb-2 mt-8 block text-xs font-bold text-espresso-900">Email</label>
            <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-12 w-full rounded-xl border border-espresso-900/15 bg-white px-4 text-sm text-espresso-900 focus:border-espresso-900 focus:outline-none"
            />
            <button type="submit" disabled={loading || !email.includes('@')} className="btn btn-butter mt-6 h-12 w-full">
                {loading ? <Loader /> : 'Send code'}
            </button>
            <p className="mt-5 text-center text-sm text-espresso-600">
                Remembered it? <Link href="/sign-in" className="font-bold text-espresso-900 underline underline-offset-4">Sign in</Link>
            </p>
        </form>
    );
}
