# Wallet Integrity

## Goal
Guarantee that wallet balances are always correct and that wallet transactions are a
complete, immutable audit trail.

## Design

### Immutable transaction ledger
`wallet_transactions` is an **append-only ledger**. Rows are never updated or deleted in
normal operation. Each row records:
- `type` — `credit` | `debit`
- `amount`
- `balance_before`
- `balance_after`
- `reference_type` / `reference_id` — links to the source (booking, refund, topup, payout,
  adjustment, commission, cancellation)
- `description`

The `balance_before` and `balance_after` columns make every transaction independently
verifiable and reconstruct the wallet history without trusting the current balance.

### Business rules
- **No cascade delete:** `wallet_transactions.wallet_id` uses `onDelete: Restrict`.
  Deleting a wallet is not possible while it has transactions.
- **No negative balance:** enforced at the application layer — a debit that would make
  `balance_after < 0` must be rejected.
- **Atomicity:** a wallet debit/credit must update the wallet balance and insert the
  ledger row inside a single transaction.

### Recommended transaction pattern (Phase 19+)
```ts
await prisma.$transaction(async (tx) => {
  // Lock the wallet row.
  const wallet = await tx.$queryRaw`
    SELECT balance FROM wallets WHERE id = ${walletId} FOR UPDATE
  `;

  const newBalance = computeNewBalance(wallet.balance, amount, type);
  if (newBalance < 0) throw new Error('Insufficient wallet balance.');

  await tx.wallet.update({
    where: { id: walletId },
    data: { balance: newBalance },
  });

  await tx.walletTransaction.create({
    data: {
      walletId,
      type,
      amount,
      balanceBefore: wallet.balance,
      balanceAfter: newBalance,
      referenceType,
      referenceId,
      description,
    },
  });
});
```

## Indexes
- `wallet_transactions_wallet_id_idx` on `wallet_transactions(wallet_id)`
- `wallet_transactions_reference_type_reference_id_idx` on
  `(reference_type, reference_id)`
- `wallet_transactions_created_at_idx`

## Multi-currency
Each wallet stores a single `currency_code`. Balances are stored in that currency. Do not
mix currencies in one wallet; use separate wallets per currency if needed.

## Security
- Wallet adjustments are restricted to `FINANCE_MANAGER` / authorized roles (enforced via
  RBAC in the backend).
- Every adjustment must have a `reference_type` = `adjustment` and a description for audit.
