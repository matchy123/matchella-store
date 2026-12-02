import SectionHeading from '@/components/home/SectionHeading';

// Shared layout for the simple information pages (delivery, exchanges, size guide, about, contact, terms)
export default function InfoPage({
    eyebrow,
    title,
    accent,
    intro,
    children,
}: {
    eyebrow: string;
    title: string;
    accent?: string;
    intro?: string;
    children: React.ReactNode;
}) {
    return (
        <div className="mx-auto max-w-3xl px-4 pb-20 pt-12 sm:px-6 lg:pt-16">
            <SectionHeading as="h1" eyebrow={eyebrow} title={title} accent={accent} />
            {intro && <p className="mt-6 text-base leading-relaxed text-espresso-700">{intro}</p>}
            <div className="mt-10 space-y-10">{children}</div>
        </div>
    );
}

export function InfoSection({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <section className="border-t border-espresso-900/10 pt-8">
            <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-espresso-900">{title}</h2>
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-espresso-700 [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-espresso-900">
                {children}
            </div>
        </section>
    );
}
