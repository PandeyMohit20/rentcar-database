# Data Retention Policy

## Purpose
Defines how long different classes of data are retained and how they are handled at the
end of their retention period. This is a **policy document** — the actual archival/cron
jobs are implemented in a later phase.

## Data Classes

### 1. Financial / transactional (long retention)
| Data | Retention | Notes |
|------|-----------|-------|
| `payments` | Indefinite (legal/compliance) | Never deleted. |
| `refunds` | Indefinite | Never deleted. |
| `invoices` | Indefinite | Never deleted. |
| `wallet_transactions` | Indefinite | Append-only ledger. |
| `bookings` / `booking_status_history` | Indefinite | Historical. |
| `trip_history` / `trip_damage` | Indefinite | Historical. |
| `audit_logs` | 7–10 years (or per regulation) | Append-only. |

### 2. Operational / activity (medium retention)
| Data | Retention | Notes |
|------|-----------|-------|
| `activity_logs` | 90–365 days | Can be purged under policy. |
| `notifications` | 180 days | Read receipts kept briefly. |
| `sessions` / `refresh_tokens` | Until expiry / revocation | Short-lived by nature. |
| `otp` | 15–30 minutes | Expiry-driven. |

### 3. Master data (active until soft-deleted)
| Data | Retention |
|------|-----------|
| `users`, `profiles`, `addresses` | Soft-deleted (`deletedAt`), retained for reconciliation. |
| `vendors`, `cars`, `branches`, `cities`, `locations` | Soft-deleted. |
| `coupons` | Soft-deleted. |

## Handling on expiry
- **Financial/historical:** never purge automatically. Archive to cold storage if
  required, but keep an immutable copy.
- **Activity/operational:** purge via a scheduled job (later phase) in dependency-safe
  order, outside business hours, in batches.
- **Master data:** apply soft-delete (`deletedAt`) rather than hard delete.

## Requirements
- All retention jobs must be **idempotent** and **logged**.
- No automatic hard-delete of any financial/historical record.
- Point-in-time recovery requires backups spanning the retention window (see
  `backup-recovery.md`).
