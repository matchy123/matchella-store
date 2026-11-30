import Image from '@/components/ui/ProductImage';
import Link from 'next/link';
import SectionHeading from './SectionHeading';

type Card = { label: string; href: string; image?: string };

// Each card shows a product photo; a plain tile if there is none yet
export default function CategoryCards({ eyebrow, title, accent, cards }: { eyebrow: string; title: string; accent?: string; cards: Card[] }) {
    return (
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
            <SectionHeading eyebrow={eyebrow} title={title} accent={accent} className="mb-8" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:gap-6">
                {cards.map((c) => (
                    <Link key={c.href} href={c.href} className="card-soft group relative block aspect-[4/5] overflow-hidden bg-oat-100">
                        {c.image && <Image
                            src={c.image}
                            alt={`Shop ${c.label}`}
                            fill
                            sizes="(min-width: 640px) 33vw, 100vw"
                            className="origin-top scale-[1.1] object-cover transition-transform duration-700 ease-out group-hover:scale-[1.14]"
                        />}
                        <div className="absolute inset-x-4 bottom-4 flex items-center justify-between rounded-full bg-cream/95 py-2 pl-5 pr-2 shadow-sm backdrop-blur">
                            <span className="text-sm font-bold text-espresso-900">{c.label}</span>
                            <span className="btn btn-butter btn-sm">Shop</span>
                        </div>
                    </Link>
                ))}
            </div>
        </section>
    );
}
