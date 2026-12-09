'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Logo from '@/components/shared/Logo';
import Loader from '@/components/ui/loaders/Loader';
import { adminFetch } from '@/lib/adminApi';
import { Eye, EyeOff } from 'react-feather';

export default function AdminLoginPage() {
    const router = useRouter();
    const [password, setPassword] = useState('');
    const [show, setShow] = useState(false);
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
                <div className="relative mt-2">
                    <input
                        id="admin-password"
                        type={show ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="h-12 w-full rounded-xl border border-espresso-900/15 bg-white pl-4 pr-11 text-sm text-espresso-900 focus:border-espresso-900 focus:outline-none"
                    />
                    <button
                        type="button"
                        onClick={() => setShow((v) => !v)}
                        aria-label={show ? 'Hide password' : 'Show password'}
                        className="absolute inset-y-0 right-0 flex items-center pr-3 text-espresso-500 hover:text-espresso-900"
                    >
                        {show ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                </div>
                {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
                <button type="submit" disabled={loading || !password} className="btn btn-butter mt-6 h-12 w-full">
                    {loading ? <Loader /> : 'Sign in'}
                </button>
            </form>
        </div>
    );
}
