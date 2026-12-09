# Purvik Gold Order Management System

A responsive order-management demo with the frontend and REST API maintained as separate applications.

## Project structure

- `frontend/` — Next.js App Router UI and static assets.
- `backend/` — Express REST API, Prisma schema, migrations, and seed script.
- `shared/` — small shared utilities used by both applications.
- PostgreSQL data files are stored outside this repository in `%LOCALAPPDATA%\PurvikGold\postgres-data`.
- Database credentials and the API key belong in the ignored `backend/.env`, not in frontend code.

The UI currently uses browser local storage and sample data. The REST API is independently usable; the UI has not yet been connected to it.

## Install and run

Install workspace dependencies:

```bash
npm install
```

Node.js 20.19 or later is recommended.

Configure `backend/.env` from [`backend/.env.example`](./backend/.env.example). Set `DATABASE_URL` to your local PostgreSQL connection and set `OMS_API_KEY` to a random secret of at least 32 characters. To generate an API key:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

The local PostgreSQL 17 database is already created, migrated, and seeded on this Windows machine. Apply future schema migrations and seed the catalog with:

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

Run the applications in separate terminals:

```bash
npm run dev:backend
npm run dev:frontend
```

The backend listens only on `127.0.0.1:4000`; the frontend is available at [http://localhost:3000](http://localhost:3000). `npm run dev` starts the frontend only. Other scripts include `npm run build`, `npm run start:backend`, `npm run db:deploy`, and `npm run db:studio`.

The current PostgreSQL installation is per-user under `%LOCALAPPDATA%\Programs\PostgreSQL\17\pgsql` and runs as a local process, not a Windows service. After a computer restart, start it from PowerShell:

```powershell
$pgBin = Join-Path $env:LOCALAPPDATA 'Programs\PostgreSQL\17\pgsql\bin'
$dataDir = Join-Path $env:LOCALAPPDATA 'PurvikGold\postgres-data'
$logFile = Join-Path $env:LOCALAPPDATA 'PurvikGold\postgres.log'
& (Join-Path $pgBin 'pg_ctl.exe') -D $dataDir -l $logFile -o '-h 127.0.0.1 -p 5432' start
```

Stop it when needed with `& (Join-Path $pgBin 'pg_ctl.exe') -D $dataDir stop -m fast`.

## Database

Prisma uses PostgreSQL and creates four application tables: `User`, `Shop`, `Product`, and `Order`. Product packaging options are stored in `Product.variants` JSONB; order lines are historical snapshots in `Order.items`. The migration retains the latest WhatsApp status on each order. Older WhatsApp log entries and activity-log records are not retained by the consolidation migration.

The seed is safe to rerun and adds the initial Aata, Daal, Daliya, and Pooha packaging options and one sample shop. It does not create a user with a default password.

## REST API

All `/api` endpoints require `Authorization: Bearer <OMS_API_KEY>`. Keep this shared admin key in `backend/.env` or another trusted local client; never put it in frontend code or expose this API publicly. User passwords are stored as scrypt hashes and are never returned by the API.

| Endpoint | Methods | Purpose |
| --- | --- | --- |
| `/api/shops` | `GET`, `POST` | List/search shops and add a shop |
| `/api/products` | `GET`, `POST` | List/search products and add packaging options |
| `/api/users` | `GET`, `POST` | List safe user fields and create a user |
| `/api/orders` | `GET`, `POST` | View orders with optional filters and insert an order |
| `/health` | `GET` | Check API and database readiness |

List endpoints accept `limit` (1-100) and `offset`. Shops and products accept `search`; orders accept `shopId`, `from`, and `to`. Order creation requires existing `shopId` and `createdById` UUIDs, plus product variant UUIDs returned from `/api/products`.

Example requests from a trusted local terminal:

```bash
curl -H "Authorization: Bearer $OMS_API_KEY" http://localhost:4000/api/products

curl -X POST http://localhost:4000/api/users \
  -H "Authorization: Bearer $OMS_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"name":"Local Admin","email":"admin@example.com","password":"REPLACE_WITH_A_STRONG_PASSWORD","role":"ADMIN"}'

curl -X POST http://localhost:4000/api/shops \
  -H "Authorization: Bearer $OMS_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"name":"Shree Ram General Store","ownerName":"Ramesh Patel","mobileNumber":"9876543210","whatsappNumber":"9876543210","address":"12, Main Bazaar, Ahmedabad","registrationDate":"2026-12-09","isActive":true}'

curl -H "Authorization: Bearer $OMS_API_KEY" \
  "http://localhost:4000/api/orders?limit=50&offset=0"
```

To create an order, read IDs from `/api/shops`, `/api/users`, and `/api/products`, then send `shopId`, `createdById`, `orderDate`, and `items` containing a `variantId` and positive `quantity` to `POST /api/orders`.

The current UI's role selector is a local demo only. Server-side user-session authentication and frontend-to-API integration are not implemented.
