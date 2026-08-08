# Performance Analysis

## Objective
Support large booking, payment, notification, audit, fleet, and multi-vendor/multi-city
volumes on a single MySQL 8 instance (Phase 18 scope — no sharding/replication yet).

## Design decisions supporting performance

### Correct data types
- UUID `VARCHAR(36)` PKs — uniform, index-friendly (though larger than `BIGINT`; the
  trade-off is accepted for public-facing identifiers).
- `Decimal` for money — exact arithmetic, no floating-point drift.
- `TinyInt` for ratings — compact.
- Proper `VarChar` lengths — smaller rows, denser indexes.

### Index strategy
Targeted indexes (see `index-analysis.md`) cover the hot query paths:
- Login/lookup: `users.email`, `users.phone`.
- Availability/booking overlap: `cars`, `car_availability`, `bookings` time/car indexes.
- Financial: `payments`, `refunds`, `wallet_transactions`, `invoices`.
- Notification/support queues: `notifications`, `support_tickets`.
- Audit/activity: `audit_logs`, `activity_logs`.

### Write-heavy tables
`audit_logs`, `activity_logs`, `wallet_transactions`, `notifications` are append-heavy.
Indexes are kept to the minimum needed for the required queries. Consider archiving old
activity/notification rows (see `data-retention.md`) to keep working tables small.

## Query patterns to optimize in the backend
1. **Booking overlap check** — use `bookings(car_id)` + `(start_at, end_at)`.
2. **Unread notifications** — `notifications(user_id, read_at)`.
3. **Agent ticket queue** — `support_tickets(assigned_to, status)`.
4. **Wallet ledger** — `wallet_transactions(wallet_id)`.
5. **Per-entity audit/activity** — `(entity, entity_id)`.

## Connection pooling
The backend should use a connection pool (Prisma pool size) sized to expected concurrency.
Keep transactions short to avoid exhausting the pool on long-held locks.

## Monitoring recommendations (later phase)
- MySQL slow query log.
- `EXPLAIN` on hot queries.
- Monitor lock waits and deadlocks.
- Track index usage via `sys.schema_unused_indexes`.

## Expected scale assumptions
- Single primary MySQL instance with connection pooling.
- Moderate read replicas / caching can be introduced later if needed, but are **out of
  scope** for Phase 18.
