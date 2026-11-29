import { Truck, MapPin, RefreshCw, Leaf } from 'lucide-react';
import { siteConfig } from '@/lib/site';
import { formatKES } from '@/lib/format';

const items = [
    { icon: Truck, title: 'Free Nairobi delivery', copy: `On orders over ${formatKES(siteConfig.freeDeliveryThreshold)}` },
    { icon: MapPin, title: 'Countrywide delivery', copy: 'We deliver to all 47 counties' },
    { icon: RefreshCw, title: 'Easy exchanges', copy: 'Swap sizes within 7 days' },
    { icon: Leaf, title: 'High-quality cotton', copy: 'Soft, breathable & made to last' },
];

export default function UspStrip() {
    return (
        <section className="border-t border-espresso-900/10">
            <div className="mx-auto grid max-w-7xl grid-cols-2 gap-y-8 px-4 py-10 sm:px-6 lg:grid-cols-4 lg:px-10">
                {items.map(({ icon: Icon, title, copy }) => (
                    <div key={title} className="flex flex-col items-center gap-2 px-2 text-center">
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-butter-200">
                            <Icon strokeWidth={1.5} className="h-5 w-5 text-espresso-800" />
                        </span>
                        <p className="mt-1 text-xs font-bold uppercase tracking-[0.12em] text-espresso-900">{title}</p>
                        <p className="text-xs text-espresso-600">{copy}</p>
                    </div>
                ))}
            </div>
        </section>
    );
}
