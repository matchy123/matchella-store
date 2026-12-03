// Feature switches. Anything not ready for customers stays off on the live site.
//
// NEXT_PUBLIC_PAYMENTS_ENABLED=true turns on M-Pesa checkout (STK prompt). While it is off,
// "Checkout" hands the bag over to WhatsApp and the checkout API refuses to start payments.
// Turn it on locally and on the dev branch's Vercel preview while testing; on production only
// once the integration has passed a real KES 1 test.
export const paymentsEnabled = process.env.NEXT_PUBLIC_PAYMENTS_ENABLED === 'true';

// Social links still set to '#' are hidden until the real profile URLs are added in lib/site.ts.
export const isRealLink = (href: string) => Boolean(href) && href !== '#';
