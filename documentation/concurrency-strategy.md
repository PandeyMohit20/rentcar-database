# Concurrency Strategy

## Problem
Multiple concurrent requests can race on shared rows (e.g., two customers trying to book
the same car, or two debits on the same wallet).

## Strategy
1. **Database as the guard** — rely on row locks and unique constraints, not on
   application-level checks that can race.
2. **Optimistic for reads, pessimistic for writes** where invariant integrity matters.

### Row locking (pessimistic)
Use `SELECT ... FOR UPDATE` inside a transaction to serialize writers on a specific row:

```sql
SELECT balance FROM wallets WHERE id = ? FOR UPDATE;
SELECT id FROM cars WHERE id = ? FOR UPDATE;
```

This blocks concurrent writers until the transaction commits, preventing lost updates and
double-booking.

### Unique constraints (idempotency & anti-race)
- `bookings.booking_number` — prevents duplicate booking creation on retry.
- `user_roles(user_id, role_id)` — prevents duplicate role assignment.
- `role_permissions(role_id, permission_id)` — prevents duplicate permission mapping.
- `coupon_usage(coupon_id, booking_id)` — prevents applying a coupon twice to a booking.
- `car_availability(car_id, date)` — one availability row per car per date.
- `payments.transaction_reference` — prevents duplicate payment captures.

### Deadlock handling
- Keep transactions short and lock rows in a consistent order.
- Retry the transaction a small number of times on `ER_LOCK_DEADLOCK` (error 1213).

## Trade-offs
- Pessimistic locking reduces concurrency on a hot row but guarantees correctness — the
  right trade for bookings and wallet balances.
- For read-heavy, non-invariant queries, no locking is needed; indexes handle performance.

## Summary
- **Booking:** `SELECT ... FOR UPDATE` on car row + overlap check + unique booking number.
- **Wallet:** `SELECT ... FOR UPDATE` on wallet row + balance check + ledger insert.
- **RBAC/coupon:** unique composite constraints.
