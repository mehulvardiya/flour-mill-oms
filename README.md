# Purvik Gold Order Management System

A JavaScript/React demo application for Purvik Gold shops, products, orders, and monthly reports.

## Run the demo

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The demo includes sample shops, aata/daal/daliya/pooha packaging, and order history. Add/edit/delete orders, add shops and products, update active status, search and filter order history, review reports, and download CSV exports.

Changes are saved in the current browser's local storage. Admin can manage records and export reports; User can view records and create orders but cannot edit or delete records, manage shops/products, or export reports. The sign-in dialog only selects the local interface role; it does not verify passwords or provide secure authentication or server-side access control. The WhatsApp action opens a prefilled click-to-chat link; it does not send messages automatically or connect to WhatsApp Business Cloud API.

## Stack

- Next.js App Router and React
- JavaScript / JSX (no TypeScript application source)
- Tailwind CSS
- Recharts and Lucide React
- PostgreSQL/Prisma schema and migration foundation for future server-backed workflows

## Optional database foundation

The demo UI works without PostgreSQL. To use the prepared schema separately, copy `.env.example` to `.env`, configure `DATABASE_URL`, and run:

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

Node.js 20.19+ is recommended. Database-backed authentication, CRUD APIs, and WhatsApp Business Cloud delivery are not enabled in the local demo.
