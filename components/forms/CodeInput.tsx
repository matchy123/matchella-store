'use client';

// One box for the 6-digit code (works with phone keyboards and pasting from email)
export default function CodeInput({ value, onChange, id = 'code' }: { value: string; onChange: (v: string) => void; id?: string }) {
    return (
        <input
            id={id}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={value}
            onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="••••••"
            className="h-14 w-full rounded-xl border border-espresso-900/15 bg-white px-4 text-center font-mono text-2xl tracking-[0.5em] text-espresso-900 focus:border-espresso-900 focus:outline-none"
        />
    );
}
