# Matchella — Architecture & Plan

Matchella is a pajama and loungewear brand selling online in **Kenya**. This document records the
stack decisions and the build plan. Last updated: 2026-11-29.

## Decisions

| Decision | Choice | Why |
|---|---|---|
| Frontend | **Next.js 14 (App Router) + Tailwind** | Next.js *is* React, plus server rendering (SEO, fast first load on mobile data, WhatsApp/Instagram link previews), image optimisation, and a built-in backend. The template already uses it. |
| Backend | **Next.js route handlers (`app/api/*`)** in the same app | One codebase, one deploy. The template's `services/*` already call `/api/...`, so the frontend keeps working. |
| Database | **PostgreSQL** (hosted on **Neon**) | Commerce data is relational (users → orders → items → variants → stock). Transactions prevent overselling. |
| ORM | **Prisma** | Typed queries and migrations. |
| Auth | **Auth.js** (email/phone + Google) | Free; customer data stays in our database. |
| Payments | **Safaricom Daraja — M-Pesa STK Push**, directly | No middleman fee, money lands in our Paybill/Till. Built behind a provider interface so cards (Paystack or similar) can be added later. |
| Images | **Cloudinary** | Upload once; it serves resized, compressed images per device via URL. |
| Email / SMS | **Resend** (email) + **Africa's Talking** (SMS) | Order confirmations. |
| Hosting | **Vercel** | Zero-config Next.js hosting; public HTTPS URL for M-Pesa callbacks. |
| Alternative considered | Medusa.js (headless commerce) | Ready-made admin, but a second server to host and learn, and M-Pesa needs a plugin. Overkill for now. |

## System map

```
╔════════════════════════════════════════════════════════════════════════╗
║                          CUSTOMERS (phone / laptop)                    ║
╚═══════════════════════════════════╤════════════════════════════════════╝
                                    │ visits matchella.co.ke
                                    ▼
┌──────────────────────── VERCEL (hosts everything) ─────────────────────┐
│                           ONE NEXT.JS APP                              │
│                                                                        │
│  ┌─────────────────────┐   ┌──────────────────┐   ┌──────────────────┐ │
│  │  STOREFRONT (front) │   │  ADMIN  /admin   │   │  BACKEND /api/*  │ │
│  │  Home, Shop, Product│   │  (owner only)    │   │                  │ │
│  │  Cart, Checkout,    │   │  Products, stock,│   │  products  cart  │ │
│  │  Account, Wishlist  │   │  photos, orders  │   │  auth     orders │ │
│  │                     │   │                  │   │  mpesa/stk-push  │ │
│  └─────────┬───────────┘   └────────┬─────────┘   │  mpesa/callback  │ │
│            └────────────────────────┴────────────►└────────┬─────────┘ │
└────────────────────────────────────────────────────────────┼───────────┘
        ┌───────────────────┬────────────────────┬───────────┴───────┐
        ▼                   ▼                    ▼                   ▼
 ┌─────────────┐   ┌────────────────┐   ┌────────────────┐  ┌────────────────┐
 │ POSTGRESQL  │   │  CLOUDINARY    │   │ SAFARICOM      │  │ EMAIL / SMS    │
 │ (Neon)      │   │  product       │   │ DARAJA         │  │ Resend +       │
 │ users,      │   │  photos        │   │ M-Pesa         │  │ Africa's       │
 │ products,   │   │                │   │ STK Push       │  │ Talking        │
 │ stock,orders│   │                │   │                │  │                │
 └─────────────┘   └────────────────┘   └────────────────┘  └────────────────┘
```

## M-Pesa checkout flow

```
 Customer            Matchella backend                   Safaricom          Database
    │                          │                            │                  │
 1. │── taps "Pay KES 3,500" ─►│                            │                  │
    │                          │── 2. create order, hold stock 5 min ──────────►│ AWAITING_PAYMENT
    │                          │── 3. STK Push request ────►│                  │
    │◄──────────── 4. M-Pesa prompt on phone ───────────────│                  │
 5. │── enters M-Pesa PIN ─────────────────────────────────►│                  │
    │                          │◄── 6. callback: success ───│                  │
    │                          │── 7. mark PAID (check amount) ────────────────►│ PAID
    │◄── 8. page polls status ─│                            │                  │
    │                          │  fallback: if no callback after ~20s,          │
    │                          │  query Safaricom for the transaction status   │
    │                          │  not paid in 5 min → hold released, CANCELLED │
```

Rule: an order is only marked **PAID** from Safaricom's server-to-server callback (or STK status
query), never from the browser.

Setup: payments go to the business **Till** (Buy Goods, `CustomerBuyGoodsOnline`). Matchella shares
the live Daraja app with AgentX (the bookkeeping agent): same keys, but Matchella only calls OAuth,
STK Push and STK Query, with its own secret callback URL per request. It must never call C2B Register
URL. Without keys, development runs a **simulated** M-Pesa (no money moves). The admin Payments page
has a KES 1–100 test prompt for checking the live setup.

Delivery is not charged at checkout (except free Nairobi delivery over KES 5,000). The shop confirms
the cost with the customer after ordering; the customer pays it into the till, and the admin records it
on the order.

## Data model

See `prisma/schema.prisma` (commented). In short: `Category` → `Product` (one price) →
`ProductColour` (with its own `ProductImage`s) → `ProductVariant` (one per size, with stock).
Also `Customer`, `Cart`/`CartItem` and `WishlistItem` (per browser), `Order`/`OrderItem` (a copy of
what was bought, at the price paid), and `Payment` (M-Pesa details). Delivery rules live in `lib/delivery.ts` and `lib/site.ts`.

## Kenya specifics

- Prices in **KES**; M-Pesa is the default payment method.
- Shipping form uses the **47 counties** and **+254** phone numbers.
- Delivery cost quoted per order and paid to the till; pickup points (e.g. G4S / Wells Fargo) later.
- WhatsApp ordering/help button.

## Build plan

**Frontend first, backend last.** The whole storefront is designed and finished against mock
`/api/*` route handlers (sample data in `lib/mock/`). The backend phase then replaces those mock
handlers with real ones behind the *same* endpoints, so the frontend doesn't need rewriting.

### Phase A: Frontend (no database)
1. ✅ **Rebrand**: Matchella name, brand palette (Espresso #3E2723 + Butter #FFEDA2), pajama categories, KES, counties, Kenyan phone
   validation, M-Pesa wording, sample catalogue and placeholder images.
2. ✅ **Visual redesign**: logo, brand palette, typography, full-screen hero blended with the header,
   clean minimal style, women's & kids' pajamas only.
3. ✅ **Finish every page**
   - ✅ Info pages: Delivery & Fees, Exchanges & Returns, Size Guide, Our Story, Contact, Terms.
   - ✅ Shop listing, product page, cart and checkout restyled; mock cart API (`lib/mock/cart.ts`);
     demo M-Pesa prompt at checkout.
   - ✅ Wishlist, sign-in/register, My account, orders list and order details, on demo
     in-memory sessions (now `server/session.ts`). Demo checkout now creates an order.
   - ✅ 404 page, FAQ, restyled search, mobile polish, SEO (page titles, share image, sitemap,
     robots). Removed the template's unused Paystack verify page.

### Phase B: Backend
Order changed so the owner can enter real products early (admin comes right after the database).

4. ✅ **Database**: PostgreSQL 16 in Docker for development (`docker-compose.yml`), Prisma schema
   (`prisma/schema.prisma`), categories in `prisma/seed-data.json` (the sample products were removed; real ones are added in the admin page).
   Products, bag, wishlist and orders now read and write the database (`server/*`).
   Demo checkout creates a PAID order and reduces stock in one transaction.
5. ✅ **Admin page** (`/admin`): dashboard, products (colours, photos, stock per size, hide or delete), arrange shop (shop order, home page rows, category card photos),
   orders (to ship → shipped → delivered, or cancel with restock). Protected by `ADMIN_PASSWORD`
   with a signed session cookie. Photos upload straight from the browser to Cloudinary (signed);
   in development without keys, to `public/uploads`.
6. ✅ **Customer accounts**: email + password stored in the database (scrypt hashes), 30-day sessions
   (random token in an httpOnly cookie, only its hash stored), limit of 5 wrong passwords per 15 min.
   Bag and wishlist follow the account; guest bag, wishlist and orders are merged in on sign-in.
   Built directly instead of Auth.js. Also: 6-digit email code to confirm the email after sign-up,
   forgot/reset password by email code (signs out other devices), and Continue with Google
   (OAuth 2.0 + PKCE; links to an existing account with the same confirmed email).
   Emails go through ZeptoMail or Resend (whichever key is set; see `server/email.ts`); in development,
   codes are printed to the server log. Codes expire after 10 minutes.
7. ✅ **Checkout with M-Pesa**: Daraja STK Push to the till, secret callback, status query fallback.
   Orders start as AWAITING_PAYMENT with stock held 5 minutes; paid when Safaricom confirms the
   right amount. Retry with another number, clear failure messages, admin test payments.
   Still to do: add the live keys to `.env` and run the first real KES 1 test (callback needs a public URL).
8. **Launch**: Neon database, Vercel hosting, Cloudflare for the domain, analytics, email/SMS notifications.

### Catalogue rules (from the owner)
- Long pajama sets only for now (short sets may be added later as a new category).
- Sizes: women M, L, XL, XXL · kids 10, 12, 14, 16 (`lib/sizes.json`).
- One price per set (the same in every size). Always sold as a set.
- Stock is held and tracked per colour × size. Each colour has its own photos.
