import { siteConfig } from '@/lib/site';

/**
 * Delivery fee known at checkout: 0 (free) for Nairobi orders over the free-delivery threshold.
 * Anything else returns null: the shop confirms the cost after the order and the customer
 * pays it separately into the till.
 */
export function deliveryFeeFor(county: string | undefined, subtotal: number): number | null {
    if (county === 'Nairobi' && subtotal >= siteConfig.freeDeliveryThreshold) return 0;
    return null;
}

export function deliveryTimeFor(county: string | undefined): string {
    return !county || county === 'Nairobi' ? siteConfig.delivery.nairobiDays : siteConfig.delivery.countrywideDays;
}
