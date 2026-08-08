# RentCar Database Architecture

## Overview

`rentcar-database` is the **single source of truth (SSoT)** for all database
structures in the RentCar SaaS platform. It owns:

- The Prisma schema (`prisma/schema.prisma`)
- All database models and relationships
- Migrations (`prisma/migrations/`)
- Seed data (`prisma/seed.js`)
- The ERD (`erd/rentcar-erd.mmd`)
- Indexes, constraints, and database documentation

The backend (`rentcar-backend`) **consumes** the Prisma Client generated from
this repository. It must **never** create its own schema or independently create
database tables.

## Ownership

| Concern                  | Owner                    |
| ------------------------ | ------------------------ |
| Prisma schema            | `rentcar-database`       |
| Database models          | `rentcar-database`       |
| Relationships            | `rentcar-database`       |
| Migrations               | `rentcar-database`       |
| Seed data                | `rentcar-database`       |
| ERD                      | `rentcar-database`       |
| Indexes / constraints    | `rentcar-database`       |
| Documentation            | `rentcar-database`       |
| Prisma Client generation | `rentcar-database` → shared |

## Tech Stack

- **MySQL 8+** — production relational database
- **Prisma ORM** — schema authoring, migrations, and typed client
- **Node.js / JavaScript** — scripts, seed, validation, tests
- **Prisma Migrate** — schema versioning
- **Mermaid ERD** — visual relationship documentation

## Normalization

The schema follows **3NF** (Third Normal Form):

- Master data is stored once and referenced by foreign keys.
- Join tables (`user_roles`, `role_permissions`, `coupon_usage`) model
  many-to-many relationships without duplication.
- Transactional entities (`bookings`, `payments`, `refunds`, `invoices`,
  `wallet_transactions`) are atomic and auditable.
- Repetitive geographic data is normalized into `cities`, `locations`,
  `branches`.
- Fleet attributes are split into `cars`, `car_images`, `car_features`,
  `car_pricing`, `car_availability`, `car_documents`, `car_insurance`.

## ID Strategy

- All primary identifiers use **UUID v4**:
  `String @id @default(uuid()) @db.VarChar(36)`.
- Public-facing entities never rely on sequential integer IDs.
- Foreign keys reference the same UUID type for consistency.
- Exception: enum-like statuses and small lookups use native enums.

## Timestamp Strategy

- `createdAt` — set once at creation (`@default(now())`).
- `updatedAt` — auto-updated (`@updatedAt`).
- `deletedAt` — soft-delete marker on master entities only.
- All timestamps are stored in **UTC**.

## Money Strategy

- **All financial values use `Decimal`** (`@db.Decimal(12, 2)` or wider).
- `Float`/`Double` are **never** used for money.
- Applies to: price, tax, discount, commission, payment, refund, wallet
  balance, invoice amount, security deposit, maintenance cost, fuel cost.

## Currency

- Financial models carry a `currencyCode` (ISO 4217-style): `INR`, `USD`,
  `AED`, `EUR`, `GBP`.
- Defaults are set to `INR` for development but the schema is **not**
  hardcoded to INR.

## Soft Deletion

Soft delete (`deletedAt` + `isDeleted`) applies to master entities:

- `users`, `profiles`, `vendors`, `cars`, `cities`, `locations`, `branches`,
  `coupons`

**Never** soft-deleted (historical/financial records):

- `payments`, `refunds`, `invoices`, `wallet_transactions`, `audit_logs`,
  `activity_logs`, `booking_status_history`, `trip_history`

## Transactions

The schema supports ACID transactions for critical flows:

- Booking creation & cancellation
- Payment & refund creation
- Wallet debits/credits
- Coupon usage
- Vendor settlement

## Historical Data

- Financial and audit records are **append-only** and preserved.
- Foreign keys on critical records use `onDelete: Restrict` / `SetNull`
  (never cascade-delete).
- `wallet_transactions` are immutable by design.

## Security

- Passwords are stored only as hashes (`passwordHash`).
- Refresh tokens are stored as hashes (`tokenHash`).
- Session tokens are stored as hashes (`sessionTokenHash`).
- OTPs are stored as hashes (`codeHash`).
- No credentials, payment secrets, or production data are committed.
- `.env` is never committed.

## Performance & Scalability

- Indexes target high-frequency query patterns (see `indexes.md`).
- Composite indexes support multi-column lookups.
- Designed for multi-city, multi-vendor, multi-branch, multi-currency,
  large fleet, and high booking/payment volume.
