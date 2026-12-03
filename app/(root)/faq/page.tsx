import type { Metadata } from 'next';
import Link from 'next/link';
import InfoPage, { InfoSection } from '@/components/shared/InfoPage';
import { siteConfig } from '@/lib/site';
import { formatKES } from '@/lib/format';
import { paymentsEnabled } from '@/lib/features';

export const metadata: Metadata = { title: 'FAQ', description: 'Answers about Matchella delivery, sizing, exchanges, fabric care and orders.' };

const link = 'font-bold text-espresso-900 underline underline-offset-4';

function Q({ q, children }: { q: string; children: React.ReactNode }) {
    return (
        <details className="group border-b border-espresso-900/10 py-4 [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-espresso-900">
                {q}
                <span className="text-lg leading-none text-espresso-500 transition-transform group-open:rotate-45">+</span>
            </summary>
            <div className="mt-3 text-sm leading-relaxed text-espresso-700">{children}</div>
        </details>
    );
}

export default function FaqPage() {
    const d = siteConfig.delivery;
    return (
        <InfoPage eyebrow="Help" title="Questions," accent="answered." intro="Everything you need to know about shopping with Matchella. Can't find your answer? We're one message away.">
            <InfoSection title="Orders & delivery">
                <Q q="How long does delivery take?">
                    Nairobi orders arrive in {d.nairobiDays}, and the rest of Kenya in {d.countrywideDays}. See <Link href="/delivery" className={link}>Delivery &amp; Fees</Link>.
                </Q>
                <Q q="How much is delivery?">
                    Nairobi delivery is <strong>free on orders over {formatKES(siteConfig.freeDeliveryThreshold)}</strong>. For other orders, the cost depends on your location: we&apos;ll contact you after you order to confirm it, and you pay delivery separately to our M-Pesa till.
                </Q>
                <Q q="How do I pay?">
                    {paymentsEnabled ? (
                        <>With M-Pesa. At checkout, enter the M-Pesa number you want to pay with and you&apos;ll get a secure prompt on that phone. Enter your M-Pesa PIN to complete your order, then send us the order on WhatsApp so we can arrange delivery. Prefer to order in a chat? Tap <strong>Ask or order on WhatsApp</strong> in your bag.</>
                    ) : (
                        <>Add your sets to your bag and tap <strong>Order on WhatsApp</strong>. We&apos;ll confirm your order and delivery in the chat, then you pay with M-Pesa.</>
                    )}
                </Q>
                <Q q="Do I need an account to order?">
                    {paymentsEnabled
                        ? 'No, you can check out as a guest. With an account you can track your orders and save your favourite sets.'
                        : 'No. Anyone can order on WhatsApp. With an account you can save your favourite sets.'}
                </Q>
                <Q q="How do I track my order?">
                    {paymentsEnabled ? (
                        <>Sign in and go to <Link href="/customer/orders" className={link}>Your orders</Link>, or message us on WhatsApp with your order number.</>
                    ) : (
                        <>Message us in the same WhatsApp chat you ordered in and we&apos;ll update you.</>
                    )}
                </Q>
            </InfoSection>

            <InfoSection title="Sizing & fit">
                <Q q="How do your pajamas fit?">
                    Our sets have a relaxed, comfortable fit. If you&apos;re between sizes, choose the bigger one for a looser feel. Check our <Link href="/size-guide" className={link}>size guide</Link>.
                </Q>
                <Q q="What sizes do you have?">
                    Women&apos;s sets come in sizes M, L, XL and XXL. Kids&apos; sets come in sizes 10, 12, 14 and 16.
                </Q>
            </InfoSection>

            <InfoSection title="Exchanges">
                <Q q="Can I exchange for a different size?">
                    Yes, within {siteConfig.exchangeDays} days of delivery, as long as the set is unworn, unwashed and has its tags. See <Link href="/exchanges" className={link}>Exchanges &amp; Returns</Link>.
                </Q>
                <Q q="What if my order arrives damaged?">
                    Let us know within {siteConfig.exchangeDays} days and we&apos;ll replace it or refund you at no extra cost.
                </Q>
            </InfoSection>

            <InfoSection title="Fabric & care">
                <Q q="What are your pajamas made of?">
                    High-quality, breathable cotton that feels soft from the very first night and gets better with every wash.
                </Q>
                <Q q="How should I wash them?">
                    Machine wash cold on a gentle cycle with similar colours, line dry in the shade, and iron on low if needed.
                </Q>
            </InfoSection>

            <InfoSection title="Still have a question?">
                <p>
                    <a href={`https://wa.me/${siteConfig.whatsappNumber}`} target="_blank" rel="noopener noreferrer" className={link}>Message us on WhatsApp</a> or visit our <Link href="/contact" className={link}>contact page</Link>.
                </p>
            </InfoSection>
        </InfoPage>
    );
}
