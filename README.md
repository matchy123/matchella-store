# Matchella

Online store for Matchella cotton pajamas for women and kids, in Kenya. Built with Next.js 14, Tailwind CSS, PostgreSQL and Prisma.
See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the stack decisions and the build plan.

## Run it on your computer

You need Node.js 20+ and Docker Desktop.

```bash
npm install            # install packages (also prepares the database client)
cp .env.example .env   # local settings (only once)
npm run db:up          # start the local PostgreSQL database in Docker
npm run db:migrate     # create / update the database tables
npm run db:seed        # create the Women and Kids categories
npm run dev            # start the site at http://localhost:3000
```

## Database commands

| Command | What it does |
|---|---|
| `npm run db:up` / `npm run db:down` | Start / stop the local database |
| `npm run db:migrate` | Apply changes from `prisma/schema.prisma` to the database |
| `npm run db:seed` | Make sure the Women and Kids categories exist (never touches products or orders) |
| `npm run db:studio` | Browse and edit the data in your browser |

## Where things are

**Frontend:** `app/` (pages), `components/`, `store/`, `services/`, `public/`
**Backend:** `server/` (database reads and writes, sessions), `app/api/` (the addresses pages call), `prisma/`
**Shared:** `lib/` (formatting, sizes, delivery rules, site settings)

- `prisma/schema.prisma`: the database design · `prisma/seed-data.json`: the categories
- `lib/site.ts`: brand settings (WhatsApp, delivery times, free-delivery threshold)
- `lib/sizes.json`: size lists (women M–XXL, kids 10–16)

## Admin page

Go to **/admin** and sign in with the `ADMIN_PASSWORD` from your `.env` file.
There you can add and edit products (colours, photos, stock per size), hide products, and move
orders from *To ship* to *Shipped* and *Delivered* (or cancel them, which puts the stock back).

Product photos upload to **Cloudinary** once `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and
`CLOUDINARY_API_SECRET` are set in `.env`. Without them (development only) photos are saved in `public/uploads/`.

## Sign-in extras

- **Email codes** (confirm email, forgot password) are sent with **ZeptoMail** (`ZEPTOMAIL_API_KEY`) or **Resend** (`RESEND_API_KEY`),
  plus `EMAIL_FROM`, ideally from a subdomain such as `noreply@auth.matchella.co.ke`.
  In development without them, the code is printed in the terminal running `npm run dev`.
- **Continue with Google** appears once `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set. In Google Cloud the
  authorised redirect URI must be `<NEXT_PUBLIC_SITE_URL>/api/auth/google/callback`.
