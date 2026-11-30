# server/: backend code

Everything that talks to the database or handles private data lives here.

- `db.ts`: the database connection (Prisma)
- `catalog.ts`: products, filters, search
- `cart.ts`, `wishlist.ts`: bag and saved items (per browser)
- `orders.ts`: placing and reading orders
- `session.ts`: browser id cookie and the temporary demo sign-in
- `errors.ts`: safe error messages for shoppers

Every file starts with `import 'server-only'`, so the build fails if a page or component
tries to import it. Pages reach this code only through the API routes in `app/api/`.
