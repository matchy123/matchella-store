'use client';

import { usePathname } from 'next/navigation';
import AnnouncementBar from './AnnouncementBar';
import Navbar from './Navbar';
import Footer from './Footer';
import WhatsappIcon from './WhatasappIcon';

// Shop header, footer and WhatsApp button, hidden on the admin pages
export default function SiteChrome({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    if (pathname.startsWith('/admin')) return <>{children}</>;
    return (
        <>
            <AnnouncementBar />
            <Navbar />
            <div className="flex-1">{children}</div>
            {!['/cart', '/checkout'].includes(pathname) && <WhatsappIcon />}
            <Footer />
        </>
    );
}
