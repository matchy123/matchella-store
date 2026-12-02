export default function AuthLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <main className="mx-auto w-full max-w-lg px-4 py-12 sm:py-16">
            <div className="rounded-3xl bg-oat-100 px-6 py-10 sm:px-10">{children}</div>
        </main>
    );
}
