import Link from 'next/link';
import { Instagram } from 'lucide-react';
import { FaTiktok, FaWhatsapp } from 'react-icons/fa';
import { isRealLink } from '@/lib/features';
import { FooterSections } from '@/constants/footer';
import { siteConfig } from '@/lib/site';
import Logo from './Logo';

export default function Footer() {
    return (
        <footer className="mt-6">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
                <div className="grid grid-cols-1 gap-10 border-t border-espresso-900/10 py-12 lg:grid-cols-[1.3fr_2fr]">
                    <div className="max-w-sm">
                        <Link href="/" aria-label="Matchella home" className="inline-block">
                            <Logo className="h-20 w-auto" />
                        </Link>
                        <p className="mt-4 text-sm leading-relaxed text-espresso-700">
                            {siteConfig.tagline} Delivered across Kenya.
                        </p>
                        <div className="mt-5 flex items-center gap-2">
                            {[
                                { href: siteConfig.social.tiktok, label: 'TikTok', icon: <FaTiktok className="h-3.5 w-3.5" /> },
                                { href: siteConfig.social.instagram, label: 'Instagram', icon: <Instagram strokeWidth={1.75} className="h-4 w-4" /> },
                                { href: `https://wa.me/${siteConfig.whatsappNumber}`, label: 'WhatsApp', icon: <FaWhatsapp className="h-4 w-4" /> },
                            ].filter((s) => isRealLink(s.href)).map((s) => (
                                <Link
                                    key={s.label}
                                    href={s.href}
                                    aria-label={s.label}
                                    className="flex h-9 w-9 items-center justify-center rounded-full border border-espresso-900/20 text-espresso-900 transition-colors hover:bg-espresso-900 hover:text-cream"
                                >
                                    {s.icon}
                                </Link>
                            ))}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
                        {FooterSections.map((section) => (
                            <div key={section.title}>
                                <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-espresso-900">{section.title}</h3>
                                <ul className="mt-4 space-y-2.5">
                                    {section.links.map((link) => (
                                        <li key={link.label}>
                                            <Link
                                                href={link.href}
                                                {...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                                                className="text-sm text-espresso-700 underline-offset-4 transition-colors hover:text-espresso-900 hover:underline"
                                            >
                                                {link.label}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="flex flex-col items-center justify-between gap-3 border-t border-espresso-900/15 py-6 text-xs text-espresso-600 sm:flex-row">
                    <p>&copy; {new Date().getFullYear()} Matchella. All rights reserved.</p>
                    <p>Delivered across Kenya</p>
                </div>
            </div>
        </footer>
    );
}
