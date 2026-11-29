import type { Metadata } from 'next';
import InfoPage, { InfoSection } from '@/components/shared/InfoPage';
import { siteConfig } from '@/lib/site';
import { formatKES } from '@/lib/format';

export const metadata: Metadata = { title: 'Delivery & Fees' };

export default function DeliveryPage() {
    const d = siteConfig.delivery;
    return (
        <InfoPage
            eyebrow="Help"
            title="Delivery &"
            accent="fees."
            intro="We deliver Matchella pajamas to all 47 counties in Kenya. Here is everything you need to know about getting your order to your door."
        >
            <InfoSection title="Delivery fees">
                <div className="overflow-hidden rounded-2xl border border-espresso-900/10">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-oat-100 text-espresso-900">
                            <tr>
                                <th className="px-4 py-3 font-bold">Where</th>
                                <th className="px-4 py-3 font-bold">Fee</th>
                                <th className="px-4 py-3 font-bold">Arrives in</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-espresso-900/10">
                            <tr>
                                <td className="px-4 py-3">Nairobi</td>
                                <td className="px-4 py-3">{formatKES(d.nairobiFee)}, <strong>free over {formatKES(siteConfig.freeDeliveryThreshold)}</strong></td>
                                <td className="px-4 py-3">{d.nairobiDays}</td>
                            </tr>
                            <tr>
                                <td className="px-4 py-3">Rest of Kenya</td>
                                <td className="px-4 py-3">{formatKES(d.countrywideFee)}</td>
                                <td className="px-4 py-3">{d.countrywideDays}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <p>The exact fee for your address is shown at checkout before you pay.</p>
            </InfoSection>

            <InfoSection title="How it works">
                <ul>
                    <li>Orders are packed and dispatched once your payment is confirmed.</li>
                    <li>We send you a message with your delivery details when your order is on its way.</li>
                    <li>Please make sure your phone number is correct so our rider or courier can reach you.</li>
                </ul>
            </InfoSection>

            <InfoSection title="Questions about your order?">
                <p>
                    Message us on{' '}
                    <a href={`https://wa.me/${siteConfig.whatsappNumber}`} target="_blank" rel="noopener noreferrer" className="font-bold text-espresso-900 underline underline-offset-4">
                        WhatsApp
                    </a>{' '}
                    with your order number and we will help you right away.
                </p>
            </InfoSection>
        </InfoPage>
    );
}
