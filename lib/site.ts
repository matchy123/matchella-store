// Brand-wide settings. Values marked CONFIRM are placeholders the owner should check before launch.
export const siteConfig = {
  name: 'Matchella',
  // the live domain in production (sitemap, robots, share links, structured data); localhost in dev
  url: process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.NODE_ENV === 'production' ? 'https://matchella.co.ke' : 'http://localhost:3000'),
  tagline: 'High-quality cotton pajamas for women and kids.',
  description:
    'Matchella makes soft, high-quality cotton pajamas for women and kids. Breathable, made to last and delivered across Kenya.',
  country: 'Kenya',
  currency: 'KES',
  // Matchella WhatsApp number (international format, no + or spaces)
  whatsappNumber: '254701021607',
  freeDeliveryThreshold: 5000,
  // CONFIRM: add the real profile links, e.g. https://www.instagram.com/<handle>
  social: {
    instagram: '#',
    tiktok: '#',
  },
  // Delivery is quoted per order (except free Nairobi orders over the threshold) and paid into the till.
  // CONFIRM: typical delivery times shown on the site
  delivery: {
    nairobiDays: '1–2 working days',
    countrywideDays: '2–4 working days',
  },
  exchangeDays: 7,
};
