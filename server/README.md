# server/: backend code

Everything that talks to the database or handles private data lives here.

- `db.ts`: the database connection (Prisma)
- `catalog.ts`: products, filters, search
- `cart.ts`, `wishlist.ts`: bag and saved items (per browser)
- `orders.ts`: creating orders (items held 5 minutes while paying), releasing unpaid holds, reading orders
- `mpesa.ts`: Safaricom Daraja calls (token, STK Push, STK Query only; never C2B Register URL). Simulated in development when keys are empty
- `notifications.ts`: emails when an order is paid (alert to ORDER_ALERT_EMAIL, confirmation to the customer)
- `payments.ts`: checkout payment flow: send prompt, retry, callback, status checks, admin test payments
- `session.ts`: browser id cookie, signed-in customer, whose bag/wishlist to use (`ownerKey`)
- `accounts.ts`: sign-up, sign-in, merging guest data into the account
- `passwords.ts`: password hashing (scrypt) · `rate-limit.ts`: limits on wrong passwords and code requests (stored in the database, shared by all servers)
- `verification.ts`, `email.ts`: 6-digit email codes (confirm email, reset password) sent via ZeptoMail or Resend
- `google.ts`: Continue with Google (OAuth with PKCE + state) · `request.ts`: visitor network address
- `errors.ts`: safe error messages for shoppers
- `admin-auth.ts`: admin password check and signed 12-hour session cookie
- `admin-route.ts`: wrapper that makes every /api/admin route require that session
- `admin-products.ts`, `admin-orders.ts`: what the admin page can change
- `uploads.ts`: photo uploads (Cloudinary, or public/uploads in development)

Every file starts with `import 'server-only'`, so the build fails if a page or component
tries to import it. Pages reach this code only through the API routes in `app/api/`.
