import type { Metadata } from 'next';
import Link from 'next/link';
import InfoPage, { InfoSection } from '@/components/shared/InfoPage';
import { siteConfig } from '@/lib/site';

export const metadata: Metadata = { title: 'Exchanges & Returns' };

export default function ExchangesPage() {
    const days = siteConfig.exchangeDays;
    return (
        <InfoPage
            eyebrow="Help"
            title="Exchanges &"
            accent="returns."
            intro={`Not quite the right fit? You can exchange your pajamas for a different size within ${days} days of delivery.`}
        >
            <InfoSection title="Size exchanges">
                <ul>
                    <li>Exchanges are accepted within <strong>{days} days</strong> of delivery.</li>
                    <li>Items must be unworn, unwashed and returned with their original tags and packaging.</li>
                    <li>For hygiene reasons, worn or washed sleepwear cannot be exchanged.</li>
                </ul>
            </InfoSection>

            <InfoSection title="Faulty or wrong item?">
                <p>
                    If your order arrives damaged or you received the wrong item, let us know within {days} days and we
                    will replace it or refund you at no extra cost.
                </p>
            </InfoSection>

            <InfoSection title="How to request an exchange">
                <ul>
                    <li>
                        Message us on{' '}
                        <a href={`https://wa.me/${siteConfig.whatsappNumber}`} target="_blank" rel="noopener noreferrer" className="font-bold text-espresso-900 underline underline-offset-4">
                            WhatsApp
                        </a>{' '}
                        with your order number and the size you would like.
                    </li>
                    <li>We will confirm availability and arrange the pickup or drop-off.</li>
                    <li>
                        Not sure about your size? Check our <Link href="/size-guide" className="font-bold text-espresso-900 underline underline-offset-4">size guide</Link> first.
                    </li>
                </ul>
            </InfoSection>
        </InfoPage>
    );
}
