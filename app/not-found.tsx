import Link from 'next/link';

export default function NotFound() {
    return (
        <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center sm:py-32">
            <p className="eyebrow">Error 404</p>
            <h1 className="mt-4 font-wide text-5xl leading-[0.95] text-espresso-900 sm:text-6xl">
                Lost in <span className="block font-accent text-[1.1em]">dreamland.</span>
            </h1>
            <p className="mt-6 text-sm leading-relaxed text-espresso-700">
                We couldn&apos;t find the page you were looking for. It may have moved, or the link may be out of date.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link href="/products" className="btn btn-butter">Shop pajamas</Link>
                <Link href="/" className="btn btn-outline">Back to home</Link>
            </div>
        </div>
    );
}
