# MySQL — Tables

Prisma is the **primary schema management system** for `rentcar-database`.

This directory is reserved for **exceptional manual SQL** that must exist outside
Prisma-managed tables (e.g., specialized maintenance scripts, reference data
imports, or legacy migration helpers).

**Do NOT create duplicate DDL for Prisma-managed tables here.**
All application tables are owned and versioned through
`prisma/schema.prisma` + `prisma/migrations/`.

See `documentation/backend-consumption.md` for the consumption workflow.

