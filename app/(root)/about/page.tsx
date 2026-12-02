import type { Metadata } from 'next';
import Link from 'next/link';
import InfoPage, { InfoSection } from '@/components/shared/InfoPage';

export const metadata: Metadata = { title: 'Our Story' };

// CONFIRM: draft brand story, edit to tell Matchella's real story
export default function AboutPage() {
    return (
        <InfoPage
            eyebrow="About"
            title="Our"
            accent="story."
            intro="Matchella started with a simple idea: everyone deserves pajamas that feel as good as a deep night's sleep."
        >
            <InfoSection title="Made for the softest version of you">
                <p>
                    We design pajama sets for women and kids in soft, high-quality cotton that breathes through warm
                    Kenyan nights and only gets better with every wash. Relaxed cuts, thoughtful details and colours
                    you will want to live in, from lazy Sunday mornings to the last chapter before bed.
                </p>
            </InfoSection>
            <InfoSection title="For you and your little ones">
                <p>
                    Our kids&apos; sets mirror our grown-up favourites, so the whole family can match at bedtime. Because
                    the best part of the day is winding down together.
                </p>
            </InfoSection>
            <InfoSection title="Proudly Kenyan">
                <p>
                    Matchella is a Kenyan brand, delivering to all 47 counties. We would love to hear from you, so say
                    hello any time on our <Link href="/contact" className="font-bold text-espresso-900 underline underline-offset-4">contact page</Link>.
                </p>
            </InfoSection>
        </InfoPage>
    );
}
