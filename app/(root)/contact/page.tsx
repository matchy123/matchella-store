import type { Metadata } from 'next';
import Link from 'next/link';
import { FaWhatsapp, FaTiktok } from 'react-icons/fa';
import { Instagram } from 'lucide-react';
import { isRealLink } from '@/lib/features';
import InfoPage, { InfoSection } from '@/components/shared/InfoPage';
import { siteConfig } from '@/lib/site';

export const metadata: Metadata = { title: 'Contact Us' };

// 254701021607 -> "0701 021 607"
function localNumber(n: string) {
    const local = '0' + n.replace(/^254/, '');
    return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
}

export default function ContactPage() {
    return (
        <InfoPage
            eyebrow="About"
            title="Say"
            accent="hello."
            intro="Questions about sizes, an order or a delivery? We are happy to help. The quickest way to reach us is on WhatsApp."
        >
            <InfoSection title="Chat with us">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <a
                        href={`https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent('Hi Matchella!')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-butter self-start"
                    >
                        <FaWhatsapp className="h-4 w-4" /> WhatsApp us
                    </a>
                    <span className="text-espresso-900">{localNumber(siteConfig.whatsappNumber)}</span>
                </div>
                <p>When messaging about an order, please include your order number.</p>
            </InfoSection>
            {(isRealLink(siteConfig.social.instagram) || isRealLink(siteConfig.social.tiktok)) && (
                <InfoSection title="Follow along">
                    <div className="flex gap-3">
                        {isRealLink(siteConfig.social.instagram) && (
                            <Link href={siteConfig.social.instagram} className="btn btn-outline btn-sm"><Instagram className="h-4 w-4" /> Instagram</Link>
                        )}
                        {isRealLink(siteConfig.social.tiktok) && (
                            <Link href={siteConfig.social.tiktok} className="btn btn-outline btn-sm"><FaTiktok className="h-3.5 w-3.5" /> TikTok</Link>
                        )}
                    </div>
                </InfoSection>
            )}
        </InfoPage>
    );
}
