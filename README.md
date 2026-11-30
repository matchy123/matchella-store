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
npm run db:seed        # load the sample products
npm run dev            # start the site at http://localhost:3000
```

## Database commands

| Command | What it does |
|---|---|
| `npm run db:up` / `npm run db:down` | Start / stop the local database |
| `npm run db:migrate` | Apply changes from `prisma/schema.prisma` to the database |
| `npm run db:seed` | Replace the catalogue with the sample products (orders are kept) |
| `npm run db:studio` | Browse and edit the data in your browser |

## Where things are

**Frontend:** `app/` (pages), `components/`, `store/`, `services/`, `public/`
**Backend:** `server/` (database reads and writes, sessions), `app/api/` (the addresses pages call), `prisma/`
**Shared:** `lib/` (formatting, sizes, delivery fees, site settings)

- `prisma/schema.prisma`: the database design · `prisma/seed-data.json`: sample products
- `lib/site.ts`: brand settings (WhatsApp, delivery fees, free-delivery threshold)
- `lib/sizes.json`: size lists (women M–XXL, kids 10–16)
