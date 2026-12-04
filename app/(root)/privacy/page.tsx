import type { Metadata } from 'next';
import Link from 'next/link';
import InfoPage, { InfoSection } from '@/components/shared/InfoPage';
import { siteConfig } from '@/lib/site';

export const metadata: Metadata = {
    title: 'Privacy Policy',
    description: 'How Matchella collects, uses and protects your personal information.',
    alternates: { canonical: '/privacy' },
};

const link = 'font-bold text-espresso-900 underline underline-offset-4';

// Written from what the site actually collects. CONFIRM: have it reviewed as the business grows.
export default function PrivacyPage() {
    return (
        <InfoPage
            eyebrow="About"
            title="Privacy"
            accent="policy."
            intro="Your privacy matters to us. This page explains what information Matchella collects, why, and the choices you have. It follows Kenya's Data Protection Act, 2019."
        >
            <InfoSection title="What we collect">
                <ul>
                    <li><strong>Order details:</strong> your name, phone number, delivery town, county and address, and your email if you give one.</li>
                    <li><strong>Payment details:</strong> the M-Pesa number you pay from and the M-Pesa receipt for your payment. We never see or store your M-Pesa PIN.</li>
                    <li><strong>Your account (optional):</strong> your name, email and a securely scrambled (hashed) password. If you sign in with Google, we receive only your name, email address and profile picture from Google.</li>
                    <li><strong>Your bag and saved items</strong>, so they are still there when you come back.</li>
                    <li><strong>Basic visit statistics</strong>, such as which pages are viewed. These are anonymous and do not identify you.</li>
                </ul>
            </InfoSection>
            <InfoSection title="How we use it">
                <ul>
                    <li>To process, deliver and support your order, and to contact you about it by phone, WhatsApp or email.</li>
                    <li>To confirm your payment with Safaricom M-Pesa and prevent fraud.</li>
                    <li>To run your account and keep you signed in.</li>
                    <li>To improve our website and products.</li>
                </ul>
                <p className="mt-3">We never sell your information, and we do not send marketing messages unless you ask us to.</p>
            </InfoSection>
            <InfoSection title="Who we share it with">
                <p>Only with the services we need to run the shop, and only what they need:</p>
                <ul>
                    <li>Safaricom (M-Pesa), to take your payment.</li>
                    <li>Our delivery riders and couriers, to bring your order to you.</li>
                    <li>Our website hosting, database, image and email providers, which store and send information on our behalf.</li>
                    <li>Google, only if you choose to sign in with Google.</li>
                </ul>
                <p className="mt-3">We may also share information if the law requires it.</p>
            </InfoSection>
            <InfoSection title="Cookies">
                <p>
                    We use a small number of essential cookies to keep your bag, keep you signed in and keep checkout secure.
                    We do not use advertising cookies.
                </p>
            </InfoSection>
            <InfoSection title="How long we keep it">
                <p>
                    We keep order and payment records for as long as the law requires for accounting and tax. You can delete your account
                    at any time by contacting us, and we will remove the personal details we no longer need.
                </p>
            </InfoSection>
            <InfoSection title="Your rights">
                <p>
                    You can ask to see the information we hold about you, correct it, or have it deleted. You can also object to how we use it.
                    Message us on <a href={`https://wa.me/${siteConfig.whatsappNumber}`} className={link}>WhatsApp</a> or through our{' '}
                    <Link href="/contact" className={link}>contact page</Link> and we will respond promptly.
                    If you are not satisfied, you can complain to the Office of the Data Protection Commissioner (ODPC) in Kenya.
                </p>
            </InfoSection>
            <InfoSection title="Keeping it safe">
                <p>
                    Our website uses encrypted connections (HTTPS), passwords are stored hashed, and access to customer information is limited to the Matchella team.
                </p>
            </InfoSection>
            <InfoSection title="Changes">
                <p>If we change this policy, we will update this page. Last updated: 4 December 2026.</p>
            </InfoSection>
        </InfoPage>
    );
}
