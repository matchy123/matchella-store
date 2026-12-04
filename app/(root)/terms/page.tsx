import type { Metadata } from 'next';
import Link from 'next/link';
import InfoPage, { InfoSection } from '@/components/shared/InfoPage';
import { siteConfig } from '@/lib/site';

export const metadata: Metadata = { title: 'Terms of Service' };

// CONFIRM: general starting draft, have it reviewed before launch
export default function TermsPage() {
    return (
        <InfoPage
            eyebrow="About"
            title="Terms of"
            accent="service."
            intro="These terms apply when you shop at Matchella. By placing an order you agree to them."
        >
            <InfoSection title="Orders and pricing">
                <ul>
                    <li>All prices are in Kenya Shillings (KES) and include applicable taxes.</li>
                    <li>An order is confirmed once payment has been received at checkout.</li>
                    <li>We may cancel an order if an item is out of stock or a price was shown in error, and will refund any payment in full.</li>
                </ul>
            </InfoSection>
            <InfoSection title="Delivery">
                <p>
                    Delivery costs are confirmed with you after you order and paid separately. Typical delivery times are listed on our <Link href="/delivery" className="font-bold text-espresso-900 underline underline-offset-4">Delivery &amp; Fees</Link> page.
                    Delivery times are estimates and may vary during busy periods.
                </p>
            </InfoSection>
            <InfoSection title="Exchanges and returns">
                <p>
                    Size exchanges are accepted within {siteConfig.exchangeDays} days of delivery. See{' '}
                    <Link href="/exchanges" className="font-bold text-espresso-900 underline underline-offset-4">Exchanges &amp; Returns</Link> for details.
                </p>
            </InfoSection>
            <InfoSection title="Your information">
                <p>
                    We only use your details to process and deliver your order and to contact you about it. We never
                    sell your information. See our <Link href="/privacy" className="font-bold text-espresso-900 underline underline-offset-4">Privacy Policy</Link> for details.
                </p>
            </InfoSection>
            <InfoSection title="Contact">
                <p>
                    Questions about these terms? <Link href="/contact" className="font-bold text-espresso-900 underline underline-offset-4">Get in touch</Link>.
                </p>
            </InfoSection>
        </InfoPage>
    );
}
