# Production Readiness

## Purpose
Summarize the readiness of the database foundation for production and list the remaining
concerns to address in later phases.

## What is ready
- **Valid & generating client** — `prisma validate` / `prisma generate` pass.
- **Migrations** — additive `initial_schema` + `hardening` migrations; `prisma migrate
  deploy` is the production path.
- **Referential integrity** — FK rules (`Restrict`/`SetNull`) protect financial/historical
  data.
- **Unique constraints** — prevent duplicates (email, registration, booking number, coupon
  code, invoice number, RBAC mappings).
- **Indexes** — cover high-frequency queries (verified by `validate-db.js`).
- **Money** — `Decimal` everywhere.
- **Security foundation** — hashed secrets, gitignored `.env`, RBAC model, append-only
  audit logs.
- **Tests** — 25 relationship/integrity tests pass; 89 validation checks pass.

## Production migration
NEVER use `prisma migrate reset` in production. Use:
```bash
npx prisma migrate deploy
```

## Production deployment checklist (later phases)
- [ ] Provision MySQL 8+ with TLS, restricted user, and least-privilege grants.
- [ ] Configure backups (full + incremental + point-in-time) — see `backup-recovery.md`.
- [ ] Enable slow-query log and monitor performance.
- [ ] Set a strong, rotated `DATABASE_URL` via a secrets manager (not `.env`).
- [ ] Apply additional indexes only via a new migration in this repo.
- [ ] Implement RBAC gating for all sensitive operations in the backend.
- [ ] Implement audit logging for all compliance-relevant actions in the backend.
- [ ] Configure connection pooling appropriately.
- [ ] Implement data retention jobs (see `data-retention.md`).

## Data retention
Follow `data-retention.md` — archive/purge activity & notifications, never purge financial
or audit records.

## Rollback plan
- Each migration is small and additive; `prisma migrate deploy` applies them in order.
- Backups enable point-in-time recovery if a rollback is ever needed.

## Out of scope (do not implement in Phase 18)
- Backend APIs, frontend, admin, payment gateway integration, deployment, AWS infra.
- Sharding, read replicas, partitioning, microservices, caching tiers, event streaming.
