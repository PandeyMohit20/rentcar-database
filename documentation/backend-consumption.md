# RentCar Database — Backend Consumption

How `rentcar-backend` consumes this database repository.

## Ownership Boundary

`rentcar-database` is the **single source of truth** for schema and migrations.
The backend must **never**:

- Create its own Prisma schema.
- Independently create/modify database tables.
- Run manual DDL outside of this repository.

## DATABASE_URL

The backend connects using the same `DATABASE_URL` convention:

```
DATABASE_URL="mysql://USER:PASSWORD@HOST:3306/rentcar"
```

Set it in the backend's environment (never committed).

## Generate Prisma Client

The Prisma Client is generated from this repository:

```bash
npm run prisma:generate   # prisma generate
```

The generated client can be consumed by the backend via a workspace/symlink or
by publishing the client package. The generated client is typed against this
schema.

## Migrations

Migrations are created and owned here:

```bash
npm run prisma:migrate   # prisma migrate dev (development)
npm run prisma:deploy    # prisma migrate deploy (production)
```

The backend applies migrations via `prisma migrate deploy` and never runs
`prisma migrate reset` in production.

## Prisma Client

```js
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
```

Use `prisma.user`, `prisma.booking`, `prisma.payment`, etc. exactly as modeled.

## Transactions

Use `prisma.$transaction` for atomic flows:

- Booking creation/cancellation
- Payment/refund creation
- Wallet debits/credits
- Coupon usage
- Vendor settlement

```js
await prisma.$transaction(async (tx) => {
  // create payment, update booking paymentStatus, maybe wallet debit
});
```

## Repository Usage

The backend should centralize queries behind repositories/services that map to
the domain models. Never bypass the Prisma Client to write raw SQL for
Prisma-managed tables.

## Schema Change Workflow

Any schema change **must** begin in `rentcar-database`:

1. Update `prisma/schema.prisma`
2. Create a migration (dev)
3. Update the ERD if relationships change
4. Update documentation
5. Validate (`prisma validate`, `db:validate`)
6. Backend picks up the new client after `prisma generate`

Backend developers must **not** create database tables independently.
