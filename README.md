# RentCar Database

**Single source of truth** for all database structures in the RentCar SaaS
platform: Prisma schema, migrations, seed data, ERD, indexes, constraints, and
database documentation.

> **Phases 17–18.** This repository builds and hardens the database foundation only.
> It does not implement backend APIs, frontend, admin, payments, or deployment.
> Phase 18 adds business-integrity enforcement, additional indexes, validation,
> tests, and hardening documentation.

---

## Project Overview

`rentcar-database` owns the complete database design for a multi-vendor,
multi-city, multi-branch, multi-currency car-rental SaaS platform. Domains
covered:

- Identity & access (users, roles, permissions, auth, sessions, OTP, profiles)
- Vendors & fleet (vendors, documents, bank accounts, cars, images, features,
  pricing, availability, documents, insurance, maintenance, fuel, GPS)
- Geography (cities, locations, branches)
- Bookings & trips (bookings, items, status history, trips, extensions,
  photos, damage)
- Financials (payments, refunds, wallets + ledger, coupons, invoices)
- Social & support (reviews, ratings, notifications, support tickets/messages)
- System (settings, activity logs, audit logs, reports, analytics)

## Architecture

See `documentation/database-architecture.md` for the full architecture
document.

Highlights:

- **UUID v4** identifiers everywhere.
- **Decimal** for all money (never Float/Double).
- **UTC** timestamps with `createdAt` / `updatedAt` / `deletedAt`.
- **Soft delete** on master entities only; financial/historical records are
  append-only.
- **No cascade-delete** of critical financial/historical records.

## Tech Stack

- **MySQL 8+**
- **Prisma ORM** (Prisma Client, Prisma Migrate)
- **Node.js / JavaScript**
- **Mermaid ERD**

## Prerequisites

- Node.js 18+
- MySQL 8+ running locally (for migration/seed/test)
- npm

## Installation

```bash
npm install
```

## MySQL Setup

1. Create a database:
   ```sql
   CREATE DATABASE rentcar CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
2. Copy environment:
   ```bash
   cp .env.example .env
   ```
3. Edit `.env` with your credentials:
   ```
   DATABASE_URL="mysql://USER:PASSWORD@HOST:3306/rentcar"
   ```

> Never commit `.env`.

## Environment Variables

| Variable              | Description                          |
| --------------------- | ------------------------------------ |
| `DATABASE_URL`        | MySQL connection string (required)   |
| `SEED_ADMIN_EMAIL`    | Dev-only admin email (optional)      |
| `SEED_ADMIN_PASSWORD` | Dev-only admin password (optional)   |

## Prisma Commands

```bash
npm run prisma:generate   # generate Prisma Client
npm run prisma:validate   # validate schema
npm run prisma:migrate    # create/apply dev migration
npm run prisma:deploy     # apply migrations to production
npm run prisma:studio     # open Prisma Studio
```

## Migration

Development:

```bash
npm run db:format         # prisma format
npm run prisma:validate   # validate
npm run prisma:generate   # generate client
npm run prisma:migrate    # migrate dev
```

Migrations: `initial_schema` (initial foundation) and `hardening` (Phase 18 —
additive indexes for business-integrity and high-frequency queries).

## Seed

```bash
npm run db:seed
```

Seeds system roles, permissions, role-permission mappings, base settings, and
(optionally) a demo admin derived from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`.

## ERD

```bash
npm run db:erd
```

Generates `erd/rentcar-erd.mmd` (Mermaid) from the Prisma schema.

## Database Conventions

See `documentation/`:

- `naming-conventions.md`
- `indexes.md`
- `constraints.md`
- `relationships.md`
- `tables.md`
- `phase-18-database-audit.md` — Phase 18 hardening audit
- `booking-concurrency.md` — double-booking protection
- `wallet-integrity.md` — immutable wallet ledger
- `audit-log-policy.md` — append-only audit policy
- `data-retention.md` — retention classes & handling
- `database-security.md` — security & secrets handling
- `transaction-strategy.md` — ACID transaction patterns
- `concurrency-strategy.md` — locking & uniqueness strategy
- `index-analysis.md` — reasoning behind each index
- `performance-analysis.md` — high-volume performance plan
- `production-readiness.md` — production checklist & remaining work

## Development Workflow

1. Edit `prisma/schema.prisma`.
2. `npm run db:format`
3. `npm run prisma:validate`
4. `npm run prisma:migrate` (creates a migration)
5. Update ERD: `npm run db:erd`
6. Update documentation as needed.
7. Validate: `npm run db:validate`
8. Run tests: `npm run db:test`

## Production Migration

```bash
npm run prisma:deploy
```

**Never** run `prisma migrate reset` against production.

## Security Rules

- No credentials in source code.
- No passwords in seed source (demo admin uses env vars only).
- OTP / session tokens / refresh tokens stored as hashes.
- No payment/API secrets committed.
- `.env` is never committed.

## Validation

```bash
npm run db:validate   # checks connection + expected tables
npm run db:test       # relationship tests (needs DB)
```

## Repository Layout

```
prisma/            schema, seed, migrations
mysql/             placeholder dirs for manual SQL (procedures/triggers/etc.)
erd/               mermaid ERD
documentation/     architecture, tables, relationships, indexes, constraints,
                   naming, backup/recovery, backend consumption
scripts/           validate-db.js, generate-erd.js
tests/             database.test.js
