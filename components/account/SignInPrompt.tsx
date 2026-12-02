import Link from 'next/link';

// Shown on account pages when nobody is signed in
export default function SignInPrompt({ title, text }: { title: string; text: string }) {
    return (
        <div className="mt-10 rounded-3xl bg-oat-100 px-6 py-16 text-center">
            <h2 className="font-display text-3xl text-espresso-900">{title}</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm text-espresso-600">{text}</p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <Link href="/sign-in" className="btn btn-butter">Sign in</Link>
                <Link href="/register" className="btn btn-outline">Create account</Link>
            </div>
        </div>
    );
}
