import { siteConfig } from '@/lib/site';
import { formatKES } from '@/lib/format';

export default function AnnouncementBar() {
    return (
        <div className="bg-espresso-950 px-4 py-2 text-center text-[11px] font-medium tracking-[0.04em] text-butter">
            Free Nairobi delivery on orders over {formatKES(siteConfig.freeDeliveryThreshold)}
        </div>
    );
}
