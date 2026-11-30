import Image from 'next/image';
import Link from 'next/link';

type Props = {
    image: string;
    eyebrow?: string;
    title: string;       // "\n" for line breaks
    accent?: string;     // italic serif word(s) at the end
    subtitle?: string;
    cta: { label: string; href: string };
    secondaryCta?: { label: string; href: string };
};

// Full-width hero: the image fills the whole width, text sits on the left
export default function HeroBanner({ image, eyebrow, title, accent, subtitle, cta, secondaryCta }: Props) {
    return (
        // Negative top margin = header height (73px / 81px), so the image runs up behind the transparent header
        <section className="relative -mt-[73px] min-h-svh w-full overflow-hidden bg-butter-100 lg:-mt-[81px]">
            <Image src={image} alt="" fill priority sizes="100vw" className="object-cover object-center" />
            {/* soft cream wash on the left so the text stays readable over the image */}
            <div className="absolute inset-0 bg-gradient-to-r from-cream/90 via-cream/60 to-transparent sm:via-cream/40" />
            {/* light wash at the top so the logo and menu read clearly over the image */}
            <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-cream/70 to-transparent" />

            <div className="relative mx-auto flex min-h-[inherit] max-w-7xl flex-col justify-center px-4 pb-20 pt-36 sm:px-6 lg:px-10 lg:pt-40">
                {eyebrow && <p className="eyebrow text-espresso-700">{eyebrow}</p>}
                <h1 className="mt-5 max-w-2xl font-wide text-[clamp(2.1rem,10.5vw,2.9rem)] leading-[0.92] text-espresso-900 sm:text-6xl lg:text-[5rem]">
                    {title.split('\n').map((line, i) => (
                        <span key={i} className="block">{line}</span>
                    ))}
                    {accent && <span className="mt-2 block max-w-xl font-accent text-[0.78em] leading-[1] text-espresso-700 [text-wrap:balance]">{accent}</span>}
                </h1>
                {subtitle && <p className="mt-6 max-w-md text-sm leading-relaxed text-espresso-800 sm:text-base">{subtitle}</p>}
                <div className="mt-8 flex flex-wrap gap-3">
                    <Link href={cta.href} className="btn btn-butter">{cta.label}</Link>
                    {secondaryCta && <Link href={secondaryCta.href} className="btn btn-outline bg-cream/70">{secondaryCta.label}</Link>}
                </div>
            </div>
        </section>
    );
}
