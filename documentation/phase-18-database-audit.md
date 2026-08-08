# Phase 18 — Database Hardening Audit

## Purpose
This document records the audit performed on the Phase 17 database foundation and the
hardening changes applied in Phase 18. It exists so that every hardening decision is
traceable and reproducible.

## Audit Scope
- Schema correctness (types, nullability, native DB types)
- Relationship integrity (FK rules, reverse relations, naming)
- Index coverage for high-frequency queries
- Unique & composite unique constraints
- Money handling (Decimal everywhere)
- Soft-delete policy on master vs. financial/historical entities
- Security (no plaintext passwords / OTP / tokens / secrets)
- Naming consistency
- Transaction-safety readiness

## Audit Findings & Resolutions

### 1. Car reverse-relation naming (fixed)
- **Finding:** The `Car` model declared reverse relations `BookingItem[]` and `Review[]`
  without a matching named relation field on `BookingItem`/`Review`. This caused a
  Prisma validation error after `prisma format`.
- **Resolution:** Renamed the reverse relation fields to `bookingItems BookingItem[]` and
  `reviews Review[]`. This is a client-level rename only — no DB column changes, so no
  migration SQL was generated for it.

### 2. Missing compound indexes for high-frequency queries (fixed)
- **Finding:** Several tables lacked indexes for the most common query patterns.
- **Resolution (new `hardening` migration, purely additive):**
  - `ActivityLog(entity, entityId)`
  - `AuditLog(entity, entityId)`
  - `AuditLog(requestId)`
  - `CarAvailability(date, status)`
  - `CarPricing(effectiveFrom, effectiveTo)`
  - `CarPricing(currencyCode)`
  - `Notification(status, createdAt)`
  - `SupportTicket(assignedTo, status)`

### 3. Rating range (by design, documented)
- **Finding:** `Review.rating` is `Int @db.TinyInt` (signed −128..127). MySQL does not
  enforce a 1–5 range at the DB layer.
- **Resolution:** The strict **1–5 rating range is a business rule enforced at the
  application (backend) layer**. The DB enforces the signed TinyInt range. This is
  documented and covered in tests.

### 4. Financial Decimal usage (confirmed)
- **Finding:** All money columns must be `Decimal`, never `Float`/`Double`.
- **Resolution:** Confirmed all financial columns use `@db.Decimal(...)`. Verified by a
  dedicated test (`Financial Decimal values preserved`).

### 5. Historical-record protection (confirmed)
- **Finding:** Financial/historical records must never be cascade-deleted.
- **Resolution:** `Payment`, `Refund`, `Invoice`, `WalletTransaction`, `AuditLog`,
  `ActivityLog`, `TripHistory`, `BookingStatusHistory` reference owning entities with
  `onDelete: Restrict` or `SetNull`, never `Cascade`. Verified by a dedicated test.

### 6. Unique constraints (confirmed present)
- `users.email`
- `cars.registrationNumber`, `cars.vin`
- `bookings.bookingNumber`
- `coupons.code`
- `invoices.invoiceNumber`
- `payments.transactionReference`
- `refunds.providerReference`
- `vendors.vendorCode`
- `UserRole(userId, roleId)`
- `RolePermission(roleId, permissionId)`
- `CouponUsage(couponId, bookingId)`
- `CarAvailability(carId, date)`
- `CarFeature(carId, name)`
- `Permission(module, action)`

## Non-Goals (explicitly out of scope for Phase 18)
- No backend APIs, no frontend, no admin, no payment-gateway integration, no deployment.
- No microservices / Kafka / Redis / ES / sharding / read-replicas / partitioning /
  event-sourcing / CQRS. Phase 18 is database hardening only.

## Conclusion
The schema is valid, referentially correct, business-rule-ready, and performance-tuned
for the required high-frequency query patterns. All changes are non-destructive and
preserve historical/financial data.
