# Transaction Strategy

## Purpose
Define how multi-step operations are wrapped in database transactions to guarantee
atomicity, consistency, isolation, and durability (ACID).

## Operations Requiring Transactions
| Operation | Entities involved |
|-----------|-------------------|
| Booking creation | Booking, BookingItem, BookingStatusHistory, (optional) CouponUsage |
| Booking cancellation | Booking (status), Refund, WalletTransaction, BookingStatusHistory |
| Payment creation | Payment, Booking (paymentStatus), Invoice |
| Refund creation | Refund, Payment (status), WalletTransaction |
| Wallet debit/credit | Wallet, WalletTransaction |
| Coupon usage | CouponUsage, Booking (discount), Coupon usage counters |
| Vendor settlement | Wallet, WalletTransaction, Invoice |

## Prisma Transactions
Use `prisma.$transaction(...)` with an interactive callback for operations that need
conditional logic:

```ts
await prisma.$transaction(async (tx) => {
  // 1. Check & lock
  // 2. Validate business rules
  // 3. Apply mutations
  // 4. Insert history / ledger rows
}, { timeout: 5000 });
```

Interactive transactions give you a `tx` client that runs all operations atomically.

## Locking Strategy
- **Row locks (`SELECT ... FOR UPDATE`)** for single-row invariants (wallet balance, car
  availability during booking).
- **Serializable-ish isolation** via explicit locking rather than relying on default
  `REPEATABLE READ` alone.
- Combine with unique constraints for idempotency (e.g., `booking_number`).

## Best Practices
- Keep transactions **short** — no external HTTP calls inside a transaction.
- Set a **timeout** to avoid long-held locks.
- **Never** swallow errors; roll back on any failure.
- Financial ledgers (`wallet_transactions`, `audit_logs`) are insert-only within a
  transaction.
- Use `Retry` for transient deadlocks (MySQL may abort one side of a deadlock).

## Isolation Levels
The default InnoDB isolation is `REPEATABLE READ`. For booking/wallet operations, use
explicit row locks to prevent phantom/overlap issues rather than demoting isolation
globally.
