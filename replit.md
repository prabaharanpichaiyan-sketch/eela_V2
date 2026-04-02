# Bake Manager

## Overview

Full-stack web application for managing a home baking business. Built with React + Vite frontend, Express API backend, and PostgreSQL database.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite + Tailwind CSS + shadcn/ui (rose #B02A5B / white modern design, Inter font)
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Auth**: Custom username/password auth with bcryptjs + session cookies
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (API server), Vite (frontend)

## Features

- **Dashboard**: Summary cards (sales, expenses, profit, pending payments), sales vs expenses chart, recent orders, low stock alerts, time range filter dropdown (All Time, Last 7 Days, Last 30 Days, Custom Range) with date-filtered API queries
- **Stock Manager**: Add/edit/delete inventory items, automatic price-per-unit calculation, low stock alerts with configurable thresholds, bulk pack support
- **Expense Tracker**: Track all expenses by dynamic categories (managed in Settings), date range filtering, auto-record on stock purchase
- **Products**: Create products with ingredient linking to stock items, automatic cost price calculation, image upload via cloud object storage
- **Orders**: Create orders selecting customer + products, automatic stock deduction, profit calculation, status tracking
- **Customer Management**: Contact directory with order history, per-customer stats (total sales, orders, profit, pending payment)
- **Payment Ledger**: Track payments per order, due/paid status, multiple payment methods
- **Schedule Calendar**: Side panel calendar showing orders by delivery date, accessible from sidebar and bottom tab bar
- **Settings Page**: Theme selection (light/dark/system), manageable expense categories (add/edit/delete), account management
- **Dark Mode**: Full dark mode support via CSS variables, persisted in localStorage
- **Notification Bell**: Shows count of pending orders + low stock items, in top bar (desktop) and mobile header

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server (auth, stock, expenses, products, customers, orders, payments, dashboard)
│   └── bake-manager/       # React + Vite frontend
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   ├── db/                 # Drizzle ORM schema + DB connection
│   └── replit-auth-web/    # Browser auth hook (useAuth)
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Database Schema

- `sessions` - Auth sessions
- `users` - User accounts (username/password auth)
- `stock_items` - Inventory items with quantities, prices, thresholds
- `expenses` - Expense records with categories
- `products` - Product catalog
- `product_ingredients` - Links products to stock items with quantities needed
- `orders` - Customer orders with totals, status, and optional delivery date
- `order_items` - Individual items in an order
- `payments` - Payment records per order
- `customers` - Customer directory

## Deployment (Netlify + Supabase)

The app is configured for serverless deployment on Netlify with Supabase PostgreSQL:

- **Frontend** → static files served by Netlify CDN
- **Backend** → Express wrapped with `serverless-http` as a Netlify Function
- **Database** → Supabase PostgreSQL (same Drizzle ORM, just different connection string)

Key files:
- `netlify.toml` — Netlify build config + redirects
- `scripts/build-netlify.sh` — Full build script for Netlify
- `artifacts/api-server/src/netlify.ts` — Serverless function entry point
- `artifacts/api-server/build-netlify.mjs` — esbuild config for the function
- `DEPLOY.md` — Step-by-step deployment guide
- `.env.example` — Required environment variables

## Key Commands

- `pnpm --filter @workspace/api-spec run codegen` — regenerate API types after spec changes
- `pnpm --filter @workspace/db run push` — push DB schema changes
- `pnpm --filter @workspace/api-server run dev` — run API server
- `pnpm --filter @workspace/bake-manager run dev` — run frontend dev server
- `pnpm run typecheck` — full typecheck across workspace
- `bash scripts/build-netlify.sh` — build for Netlify deployment

## API Routes

All routes mounted at `/api`. Auth-protected routes require valid session.

- `GET /healthz` — Health check
- Auth: `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/user`
- Stock: `GET/POST /stock`, `GET/PATCH/DELETE /stock/:id`, `GET /stock/low`
- Expenses: `GET/POST /expenses`, `PATCH/DELETE /expenses/:id`
- Products: `GET/POST /products`, `GET/PATCH/DELETE /products/:id`
- Customers: `GET/POST /customers`, `GET/PATCH/DELETE /customers/:id`, `GET /customers/:id/orders`
- Orders: `GET/POST /orders`, `GET/PATCH /orders/:id`
- Payments: `GET/POST /payments`, `GET /payments/due`
- Dashboard: `GET /dashboard/summary`, `GET /dashboard/sales-expenses`, `GET /dashboard/recent-orders`
- Storage: `POST /storage/uploads/request-url`, `GET /storage/objects/:objectPath`
