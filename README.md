# Purvik Gold Order Management System

A responsive order-management application with a Next.js frontend and a separate Express/Prisma API backed by local PostgreSQL.

## Project structure

- `frontend/` — Next.js App Router UI and static assets.
- `backend/` — Express REST API, Prisma schema, migrations, and seed script.
- `shared/` — small shared utilities used by both applications.
- PostgreSQL data files are stored outside this repository in `%LOCALAPPDATA%\PurvikGold\postgres-data`.
- Database credentials belong in the ignored `backend/.env`. The frontend's server-side API proxy uses the backend API key from the ignored `frontend/.env.local`; the key is never sent to the browser.
- The UI uses PostgreSQL as its only data source. Any older browser-local snapshot is ignored and is not imported.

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

Copy [`frontend/.env.example`](./frontend/.env.example) to `frontend/.env.local`, then set `BACKEND_API_KEY` to the same value as `OMS_API_KEY` in `backend/.env`. Set `OMS_SESSION_SECRET` to a separate random secret of at least 32 bytes; generate each secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Keep both values server-side; do not rename them to `NEXT_PUBLIC_*` variables.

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

The backend listens only on `127.0.0.1:4000`; the frontend is available at [http://localhost:3000](http://localhost:3000) and also binds only to loopback. `npm run dev` starts the frontend only. Other scripts include `npm run build`, `npm run start:backend`, `npm run db:deploy`, and `npm run db:studio`.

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

The seed command is intentionally a no-op so it cannot add sample shops or products. Add your own records in the application. Only administrator accounts are stored in the `User` table, and orders have no relation to users.

## REST API

All `/api` endpoints require `Authorization: Bearer <OMS_API_KEY>`. The Next.js server-side proxy supplies this key to the backend; browser requests use only same-origin `/api/oms/...` URLs. The UI and proxy are bound to loopback for local use. Do not expose either server publicly. User passwords are stored as scrypt hashes and are never returned by the API.

| Endpoint | Methods | Purpose |
| --- | --- | --- |
| `/api/auth/login` | `POST` | Verify an active administrator's username and password |
| `/api/auth/session` | `GET` | Restore the current admin session |
| `/api/auth/logout` | `POST` | End the current admin session |
| `/api/bootstrap` | `GET` | Load shops, products, and complete order history for the UI |
| `/api/shops` | `GET`, `POST`, `PATCH` | List/search shops, add a shop, and update active status |
| `/api/products` | `GET`, `POST`, `PATCH` | List/search products, add packaging options, and update active status |
| `/api/users` | `GET`, `POST` | List safe administrator fields and create an administrator |
| `/api/orders` | `GET`, `POST` | View orders with optional filters and insert an order |
| `/api/orders/:id` | `PATCH`, `DELETE` | Update or delete an order |
| `/api/orders/:id/whatsapp` | `PATCH` | Save the click-to-WhatsApp status |
| `/health` | `GET` | Check API and database readiness |

List endpoints accept `limit` (1-100) and `offset`. Shops and products accept `search`; orders accept `shopId`, `from`, and `to`. Order creation requires existing `shopId` and product variant UUIDs returned from `/api/products`; order entry does not require a user account.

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

To create an order through the API, read IDs from `/api/shops` and `/api/products`, then send `shopId`, `orderDate`, and `items` containing a `variantId` and positive `quantity` to `POST /api/orders`.

The UI reads and writes shops, products, and orders through PostgreSQL only. Older browser-local snapshots are ignored and are not shown or merged. Visitors can view records and place orders without signing in. Admin sign-in checks credentials against an active `ADMIN` user; passwords are stored as scrypt hashes, and admin access is held in an HTTP-only signed cookie for eight hours. Shop/product changes and order deletion require that admin session. Admin logout expires the cookie, clears the browser's site cache, and reloads the app. Keep this setup on the local machine.
