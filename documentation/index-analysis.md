# Index Analysis

## Purpose
Explain why each important index exists and how it supports high-frequency query
patterns. This complements the general `indexes.md` by focusing on the reasoning and the
Phase 18 additions.

## Identity & login
- `users(email)` unique — login lookup by email.
- `users(phone)` — lookup by phone.
- `users(status)` — filtering by account status.
- `sessions(user_id)`, `sessions(expires_at)` — session validation/cleanup.
- `refresh_tokens(user_id)`, `refresh_tokens(expires_at)` — token refresh/cleanup.
- `otp(user_id, purpose)` — OTP verification flows.

## Vendors & fleet
- `vendors(status)`, `vendors(verification_status)` — vendor onboarding/listing.
- `cars(vendor_id)`, `cars(branch_id)` — fleet by vendor/branch.
- `cars(status)` — available-car queries.
- `cars(registration_number)` unique, `cars(vin)` unique — enforcement + lookup.
- `cars(brand, model)` — catalog filtering.
- `car_availability(car_id, date)` unique — availability per car/date.
- `car_availability(date, status)` (Phase 18) — daily availability sweeps.
- `car_pricing(car_id, status)` — active pricing lookup.
- `car_pricing(effective_from, effective_to)` (Phase 18) — pricing effective-date queries.
- `car_pricing(currency_code)` (Phase 18) — currency-based pricing queries.

## Bookings
- `bookings(booking_number)` unique — idempotency + lookup.
- `bookings(user_id)` — customer booking history.
- `bookings(car_id)` — overlap/double-booking checks.
- `bookings(vendor_id)` — vendor booking reports.
- `bookings(status)`, `bookings(payment_status)` — status filters.
- `bookings(start_at)`, `bookings(end_at)` — time-range queries & overlap checks.

## Financial
- `payments(booking_id)` — payments for a booking.
- `payments(status)` — payment status dashboards.
- `payments(paid_at)` — revenue-by-date.
- `refunds(payment_id)`, `refunds(booking_id)`, `refunds(status)` — refund lookups.
- `wallet_transactions(wallet_id)` — wallet ledger.
- `wallet_transactions(reference_type, reference_id)` — trace a source to a transaction.
- `wallet_transactions(created_at)` — time-based ledger queries.
- `invoices(invoice_number)` unique, `invoices(status)`, `invoices(invoice_date)`.

## Coupons
- `coupons(code)` unique — redemption lookup.
- `coupons(status)` — active coupon listing.
- `coupon_usage(user_id)`, `coupon_usage(coupon_id, booking_id)` unique.

## Notifications & support
- `notifications(user_id)`, `notifications(user_id, read_at)` — unread counts/list.
- `notifications(created_at)`, `notifications(status, created_at)` (Phase 18) — batch
  send/cleanup.
- `support_tickets(user_id)`, `support_tickets(status)`, `support_tickets(priority)`.
- `support_tickets(assigned_to)`, `support_tickets(assigned_to, status)` (Phase 18) —
  agent queues.

## Logs & audit
- `activity_logs(user_id)`, `activity_logs(action)`, `activity_logs(module)`,
  `activity_logs(created_at)`.
- `activity_logs(entity, entity_id)` (Phase 18) — per-entity activity.
- `audit_logs(user_id)`, `audit_logs(action)`, `audit_logs(module)`,
  `audit_logs(created_at)`.
- `audit_logs(entity, entity_id)` (Phase 18) — per-entity audit trail.
- `audit_logs(request_id)` (Phase 18) — correlate a request across logs.

## Index maintenance notes
- Indexes are additive and non-destructive.
- Avoid over-indexing write-heavy tables; every index slows writes marginally.
- The listed indexes target the highest-frequency read patterns without redundancy.
