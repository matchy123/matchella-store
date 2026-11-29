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
    │                          │── 2. create order ────────────────────────────►│ PENDING
    │                          │── 3. STK Push request ────►│                  │
    │◄──────────── 4. M-Pesa prompt on phone ───────────────│                  │
 5. │── enters M-Pesa PIN ─────────────────────────────────►│                  │
    │                          │◄── 6. callback: success ───│                  │
    │                          │── 7. mark PAID, reduce stock ─────────────────►│ PAID
    │                          │── 8. SMS / email ─► customer                  │
    │◄── 9. "Order confirmed" ─│                            │                  │
    │                          │  fallback: if no callback in ~60s,            │
    │                          │  query Safaricom for the transaction status   │
```

Rule: an order is only marked **PAID** from Safaricom's server-to-server callback (or STK status
query), never from the browser.

Daraja requirements: a Safaricom **Paybill or Till** number, a Daraja developer account, and
Go-Live approval (business documents). Development uses the Daraja sandbox in the meantime.

## Data model (first version)

`User`, `Address`, `Category`, `Product`, `ProductVariant` (size, colour, stock, price),
`ProductImage`, `Cart` / `CartItem`, `Order` / `OrderItem`, `Payment` (M-Pesa receipt, phone,
amount, status), `DeliveryZone` (Nairobi CBD, Nairobi environs, other counties — fee per zone).

## Kenya specifics

- Prices in **KES**; M-Pesa is the default payment method.
- Shipping form uses the **47 counties** and **+254** phone numbers.
- Delivery fees by zone; pickup points (e.g. G4S / Wells Fargo) later.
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
     in-memory sessions (`lib/mock/session.ts`). Demo checkout now creates an order.
   - ✅ 404 page, FAQ, restyled search, mobile polish, SEO (page titles, share image, sitemap,
     robots). Removed the template's unused Paystack verify page.

### Phase B: Backend
4. **Database + products**: Prisma schema, Neon, seed data; swap the mock product routes.
5. **Auth + cart + orders**: Auth.js and real cart/order APIs.
6. **Checkout with M-Pesa**: Daraja STK Push, callback, status query, order creation.
7. **Admin dashboard**: products, photos (Cloudinary), stock, order status.
8. **Launch**: domain, analytics, email/SMS notifications.
