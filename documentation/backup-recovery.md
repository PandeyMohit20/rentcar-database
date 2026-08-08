# RentCar Database — Backup & Recovery Strategy

> **Status:** Strategy only. No cloud backups are implemented in Phase 17.

## Guiding Principles

- Financial and audit records are **append-only** and must be recoverable.
- Backups protect against data loss, corruption, and operational error.
- Recovery must be **tested**, not just assumed.

## Backup Types

### Full Backups
- Periodic complete snapshot of the MySQL database.
- Recommended: daily full backup during a low-traffic window.
- Use `mysqldump` (logical) or physical snapshot tooling.

### Incremental Backups
- Capture changes since the last full/incremental backup.
- Recommended: hourly or more frequent binary-log-based increments.

### Point-in-Time Recovery (PITR)
- Requires **binary logging** to be enabled on the MySQL server.
- Combine full backup + binary logs to restore to an exact timestamp/location.
- Enable `binlog_format = ROW` for safer PITR.

## Restore Process

1. Choose target restore point (full backup + applicable increments/logs).
2. Restore the full backup into a staging database.
3. Apply incremental backups in order.
4. Apply binary logs up to the target point.
5. Validate integrity (row counts, FK integrity, sample queries).
6. Cut over once verified.

## Restore Testing

- Schedule periodic restore drills (e.g., monthly) into a staging environment.
- Verify:
  - Schema is intact.
  - Critical tables (`payments`, `refunds`, `invoices`,
    `wallet_transactions`, `audit_logs`) are complete.
  - Application can connect and run health checks.

## Retention

- Define retention windows per policy (e.g., daily fulls for 30 days,
  weekly fulls for 12 weeks, monthly for 12 months).
- Retain binary logs long enough to support PITR within the retention window.

## Encryption

- Encrypt backups at rest (object storage SSE or client-side encryption).
- Encrypt backup transfers in transit (TLS).
- Protect encryption keys separately from backup data.

## Disaster Recovery

- Define RPO (Recovery Point Objective) and RTO (Recovery Time Objective).
- Replicate backups off-site / to a different region.
- Document a runbook for failover and restore.

## Operational Notes

- Never store backups inside the repository (see `.gitignore` → `backups/`).
- Never commit `.env` or credentials.
- Production restore is a controlled, documented operation.
