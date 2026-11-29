import { siteConfig } from '@/lib/site';

// Delivery fee for a county. Free in Nairobi over the free-delivery threshold.
export function deliveryFeeFor(county: string | undefined, subtotal: number): number {
    if (!subtotal) return 0;
    const isNairobi = !county || county === 'Nairobi';
    if (isNairobi) return subtotal >= siteConfig.freeDeliveryThreshold ? 0 : siteConfig.delivery.nairobiFee;
    return siteConfig.delivery.countrywideFee;
}

export function deliveryTimeFor(county: string | undefined): string {
    return !county || county === 'Nairobi' ? siteConfig.delivery.nairobiDays : siteConfig.delivery.countrywideDays;
}
