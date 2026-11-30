'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { Eye, EyeOff } from 'react-feather';
import CodeInput from '@/components/forms/CodeInput';
import Loader from '@/components/ui/loaders/Loader';
import axiosInstance from '@/lib/axiosInstance';
import useFirstNameStore from '@/store/usernameStore';

function ResetForm() {
    const router = useRouter();
    const params = useSearchParams();
    const { setFirstname } = useFirstNameStore();
    const [email, setEmail] = useState(params.get('email') ?? '');
    const [code, setCode] = useState('');
    const [password, setPassword] = useState('');
    const [show, setShow] = useState(false);
    const [loading, setLoading] = useState(false);

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();
        setLoading(true);
        try {
            const { data } = await axiosInstance.post('/auth/reset-password', { email, code, password });
            localStorage.setItem('firstname', data.firstname);
            setFirstname(data.firstname);
            toast.success(data.message);
            router.push('/customer');
        } catch (err: any) {
            toast.error(err?.response?.data?.message || 'Something went wrong');
        } finally {
            setLoading(false);
        }
    }

    const input = 'h-12 w-full rounded-xl border border-espresso-900/15 bg-white px-4 text-sm text-espresso-900 focus:border-espresso-900 focus:outline-none';

    return (
        <form onSubmit={onSubmit}>
            <p className="eyebrow">Forgot password</p>
            <h1 className="mt-2 font-display text-4xl text-espresso-900">Choose a new password</h1>
            <p className="mt-2 text-sm text-espresso-600">Enter the code we emailed you and your new password.</p>

            <label htmlFor="email" className="mb-2 mt-8 block text-xs font-bold text-espresso-900">Email</label>
            <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />

            <label htmlFor="code" className="mb-2 mt-5 block text-xs font-bold text-espresso-900">Code</label>
            <CodeInput value={code} onChange={setCode} />

            <label htmlFor="new-password" className="mb-2 mt-5 block text-xs font-bold text-espresso-900">New password</label>
            <div className="relative">
                <input
                    id="new-password"
                    type={show ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${input} pr-11`}
                />
                <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute inset-y-0 right-0 flex items-center pr-3 text-espresso-500">
                    {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
            </div>
            <p className="mt-2 text-xs text-espresso-600">At least 8 characters, with an uppercase letter, a lowercase letter and a number.</p>

            <button type="submit" disabled={loading || code.length !== 6 || password.length < 8 || !email} className="btn btn-butter mt-6 h-12 w-full">
                {loading ? <Loader /> : 'Save new password'}
            </button>
            <p className="mt-5 text-center text-sm text-espresso-600">
                No code? <Link href="/forgot-password" className="font-bold text-espresso-900 underline underline-offset-4">Send a new one</Link>
            </p>
        </form>
    );
}

export default function ResetPasswordPage() {
    return (
        <Suspense>
            <ResetForm />
        </Suspense>
    );
}
