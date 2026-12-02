'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Logo from '@/components/shared/Logo';
import Loader from '@/components/ui/loaders/Loader';
import { adminFetch } from '@/lib/adminApi';

export default function AdminLoginPage() {
    const router = useRouter();
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            await adminFetch('/api/admin/login', { method: 'POST', body: { password } });
            router.push('/admin');
            router.refresh();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="flex min-h-screen items-center justify-center px-4">
            <form onSubmit={onSubmit} className="w-full max-w-sm rounded-3xl bg-cream p-8 shadow-sm">
                <Logo className="mx-auto h-14 w-auto" />
                <h1 className="mt-6 text-center font-display text-3xl text-espresso-900">Shop admin</h1>
                <p className="mt-1 text-center text-sm text-espresso-600">Sign in to manage products and orders.</p>
                <label htmlFor="admin-password" className="mt-8 block text-xs font-bold text-espresso-900">Password</label>
                <input
                    id="admin-password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-2 h-12 w-full rounded-xl border border-espresso-900/15 bg-white px-4 text-sm text-espresso-900 focus:border-espresso-900 focus:outline-none"
                />
                {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
                <button type="submit" disabled={loading || !password} className="btn btn-butter mt-6 h-12 w-full">
                    {loading ? <Loader /> : 'Sign in'}
                </button>
            </form>
        </div>
    );
}
