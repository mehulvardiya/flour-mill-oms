# Purvik Gold Order Management System

A responsive order-management application with a Next.js frontend and a separate Express API using the node-postgres (`pg`) driver with local PostgreSQL.

## Project structure

- `frontend/` — Next.js App Router UI and static assets.
- `backend/` — Express REST API, PostgreSQL SQL migrations, and seed script.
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

The local PostgreSQL 17 database is already created and contains the current application data. Apply SQL migrations and optionally run the no-op demo seed command with:

```bash
npm run db:migrate
npm run db:seed
```

Run the applications in separate terminals:

```bash
npm run dev:backend
npm run dev:frontend
```

The backend listens only on `127.0.0.1:4000`; the frontend is available at [http://localhost:3000](http://localhost:3000) and also binds only to loopback. `npm run dev` starts the frontend only. Other scripts include `npm run build`, `npm run start:backend`, and `npm run db:deploy`.

The current PostgreSQL installation is per-user under `%LOCALAPPDATA%\Programs\PostgreSQL\17\pgsql` and runs as a local process, not a Windows service. After a computer restart, start it from PowerShell:

```powershell
$pgBin = Join-Path $env:LOCALAPPDATA 'Programs\PostgreSQL\17\pgsql\bin'
$dataDir = Join-Path $env:LOCALAPPDATA 'PurvikGold\postgres-data'
$logFile = Join-Path $env:LOCALAPPDATA 'PurvikGold\postgres.log'
& (Join-Path $pgBin 'pg_ctl.exe') -D $dataDir -l $logFile -o '-h 127.0.0.1 -p 5432' start
```

Stop it when needed with `& (Join-Path $pgBin 'pg_ctl.exe') -D $dataDir stop -m fast`.

## Database

The backend connects directly to PostgreSQL through `pg`; there is no ORM. It creates four application tables: `User`, `Shop`, `Product`, and `Order`. Product packaging options are stored in `Product.variants` JSONB; order lines are historical snapshots in `Order.items`. SQL migrations live in `backend/db/migrations` and are applied automatically at backend startup or with `npm run db:migrate`. The first migration detects an existing four-table installation and records it as the baseline without changing or deleting its data.

The seed command is intentionally a no-op so it cannot add sample shops or products. Add your own records in the application. The `User` table stores admin and normal-user login accounts; orders do not have a user relation.

## REST API

All `/api` endpoints require `Authorization: Bearer <OMS_API_KEY>`. The Next.js server-side proxy supplies this key to the backend; browser requests use only same-origin `/api/oms/...` URLs. The UI and proxy are bound to loopback for local use. Do not expose either server publicly. User passwords are stored as scrypt hashes and are never returned by the API.

| Endpoint | Methods | Purpose |
| --- | --- | --- |
| `/api/auth/login` | `POST` | Verify an active user's username and password |
| `/api/auth/session` | `GET` | Restore the current user or admin session |
| `/api/auth/logout` | `POST` | End the current session |
| `/api/bootstrap` | `GET` | Load shops, products, and complete order history for the UI |
| `/api/shops` | `GET`, `POST`, `PATCH` | List/search shops, add a shop, and update active status |
| `/api/products` | `GET`, `POST`, `PATCH` | List/search products, add packaging options, and update active status |
| `/api/users` | `GET`, `POST` | List normal users and create a normal-user account (admin session required) |
| `/api/users/:id` | `PATCH` | Activate or deactivate a normal-user account (admin session required) |
| `/api/users/:id/password` | `PATCH` | Reset a normal user's password (admin session required) |
| `/api/orders` | `GET`, `POST` | View orders with optional filters and insert an order |
| `/api/orders/:id` | `PATCH`, `DELETE` | Update or delete an order |
| `/health` | `GET` | Check API and database readiness |

List endpoints accept `limit` (1-100) and `offset`. Shops and products accept `search`; orders accept `shopId`, `from`, and `to`. Order creation requires an authenticated user and existing `shopId` and product variant UUIDs returned from `/api/products`.

Example requests from a trusted local terminal:

```bash
curl -H "Authorization: Bearer $OMS_API_KEY" http://localhost:4000/api/products

curl -X POST http://localhost:4000/api/users \
  -H "Authorization: Bearer $OMS_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"name":"Order Entry User","email":"user@example.com","password":"REPLACE_WITH_A_STRONG_PASSWORD","role":"USER"}'

curl -X POST http://localhost:4000/api/shops \
  -H "Authorization: Bearer $OMS_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"name":"Shree Ram General Store","ownerName":"Ramesh Patel","mobileNumber":"9876543210","address":"12, Main Bazaar, Ahmedabad","registrationDate":"2026-12-09","isActive":true}'

curl -H "Authorization: Bearer $OMS_API_KEY" \
  "http://localhost:4000/api/orders?limit=50&offset=0"
```

To create an order through the API, read IDs from `/api/shops` and `/api/products`, then send `shopId`, `orderDate`, and `items` containing a `variantId` and positive `quantity` to `POST /api/orders`.

The UI reads and writes shops, products, and orders through PostgreSQL only. Older browser-local snapshots are ignored and are not shown or merged. Visitors can view records without signing in; users and admins must sign in to place orders. Admins can create normal-user accounts, reset their passwords, activate or deactivate them, and manage shops/products; only admins can edit or delete orders. Inactive users cannot sign in. Passwords are stored as scrypt hashes, and signed-in sessions use an HTTP-only cookie for eight hours. Admin logout expires the cookie, clears the browser's site cache, and reloads the app. Keep this setup on the local machine.
