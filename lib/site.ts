function siteUrl() {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '');
  const isProd = process.env.NODE_ENV === 'production';
  if (fromEnv && !(isProd && /localhost|127\.0\.0\.1/.test(fromEnv))) return fromEnv;
  return isProd ? 'https://matchella.co.ke' : 'http://localhost:3000';
}

// Brand-wide settings. Values marked CONFIRM are placeholders the owner should check before launch.
export const siteConfig = {
  name: 'Matchella',
  // the live domain in production (sitemap, robots, share links, structured data); localhost in dev.
  // A localhost value is ignored in production so Google is never sent to localhost.
  url: siteUrl(),
  tagline: 'High-quality cotton pajamas for women and kids.',
  description:
    'Matchella makes soft, high-quality cotton pajamas for women and kids. Breathable, made to last and delivered across Kenya.',
  country: 'Kenya',
  currency: 'KES',
  // Matchella WhatsApp number (international format, no + or spaces)
  whatsappNumber: '254701021607',
  freeDeliveryThreshold: 5000,
  // official profiles; TikTok first (the main channel) everywhere they are listed
  social: {
    tiktok: 'https://www.tiktok.com/@_matchella__',
    instagram: 'https://www.instagram.com/_matchella_/',
  },
  // Delivery is quoted per order (except free Nairobi orders over the threshold) and paid into the till.
  // CONFIRM: typical delivery times shown on the site
  delivery: {
    nairobiDays: '1–2 working days',
    countrywideDays: '2–4 working days',
  },
  exchangeDays: 7,
};
