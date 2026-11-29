'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';

export default function Newsletter() {
    const [email, setEmail] = useState('');

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            toast.error('Please enter a valid email address');
            return;
        }
        // TODO (backend phase): save the subscriber
        toast.success('Welcome to the Matchella Club');
        setEmail('');
    }

    return (
        <section className="mt-10 bg-espresso-900 text-cream">
            <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6 lg:py-20">
                <p className="eyebrow text-butter">Matchella Club</p>
                <h2 className="mt-5 font-wide text-4xl leading-[0.95] sm:text-5xl">
                    Your nightly <span className="whitespace-nowrap font-accent text-[1.12em] text-butter">wind-down.</span>
                </h2>
                <p className="mx-auto mt-4 max-w-md text-sm text-espresso-100">
                    Be first to hear about new cotton sets, restocks and members-only offers, straight to your inbox.
                </p>
                <form onSubmit={handleSubmit} className="mx-auto mt-8 flex max-w-md flex-col gap-3 sm:flex-row">
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@email.com"
                        aria-label="Email address"
                        className="w-full rounded-full border border-cream/25 bg-white/5 px-5 py-3 text-sm text-cream placeholder:text-cream/40 focus:border-butter focus:outline-none"
                    />
                    <button type="submit" className="btn btn-butter shrink-0">
                        Subscribe
                    </button>
                </form>
            </div>
        </section>
    );
}
