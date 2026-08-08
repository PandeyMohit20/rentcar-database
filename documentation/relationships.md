# RentCar Database — Relationships

This document describes all major relationships in the schema. All foreign keys
reference UUID v4 primary keys.

---

## 1-to-1

| From          | To                | Notes                              |
| ------------- | ----------------- | ---------------------------------- |
| `User`        | `Profile`         | `profiles.userId` unique            |
| `User`        | `Wallet`          | `wallets.userId` unique             |
| `Booking`     | `TripHistory`     | `trip_history.bookingId` unique     |
| `Car`         | `RatingSummary`   | optional                            |
| `Vendor`      | `RatingSummary`   | optional (alternate target)         |

---

## 1-to-Many

| From      | To                            |
| --------- | ----------------------------- |
| `User`    | `Address`, `RefreshToken`, `Session`, `Otp`, `Notification`, `SupportTicket`, `ActivityLog`, `AuditLog`, `Review`, `Payment`, `Booking`, `Invoice`, `TripExtension` |
| `Role`    | `UserRole`, `RolePermission` |
| `Permission` | `RolePermission`           |
| `Vendor`  | `VendorDocument`, `VendorBankAccount`, `Car`, `Branch`, `Location`, `Booking`, `Invoice` |
| `City`    | `Location`                   |
| `Location`| `Branch`                     |
| `Car`     | `CarImage`, `CarFeature`, `CarPricing`, `CarAvailability`, `CarDocument`, `CarInsurance`, `Maintenance`, `FuelLog`, `GpsDevice`, `Booking`, `Review` |
| `Booking` | `BookingItem`, `BookingStatusHistory`, `Payment`, `Refund`, `Invoice`, `TripExtension`, `CouponUsage`, `Review` |
| `TripHistory` | `TripPhoto`, `TripDamage`  |
| `Payment` | `Refund`                     |
| `Wallet`  | `WalletTransaction`          |
| `Coupon`  | `CouponUsage`                |
| `SupportTicket` | `SupportMessage`         |

---

## Many-to-Many

| Left       | Right         | Join table          |
| ---------- | ------------- | ------------------- |
| `User`     | `Role`        | `user_roles`        |
| `Role`     | `Permission`  | `role_permissions`  |

---

## Key FK Rules

| Edge                         | onDelete       | Rationale                            |
| ---------------------------- | -------------- | ------------------------------------ |
| `Booking.user` / `.car` / `.vendor` | Restrict | Preserve financial/history           |
| `Payment.booking` / `.user`  | Restrict       | Append-only financial                |
| `Refund.payment` / `.booking`| Restrict       | Append-only financial                |
| `WalletTransaction.wallet`   | Restrict       | Immutable ledger                     |
| `Invoice.*`                  | Restrict       | Append-only financial                |
| `AuditLog.user` / `ActivityLog.user` | SetNull | Keep log on user removal (not delete) |
| `Car` children (images, features, pricing, ...) | Cascade | Owned composite data |

---

## ERD

The authoritative Mermaid ERD is in `erd/rentcar-erd.mmd` (generated from the
schema via `npm run db:erd`).

## Major graph (summary)

```
User -> Profile
User -> Address (many)
User -> Role (via user_roles)
Role -> Permission (via role_permissions)
Vendor -> Car (many)
Car -> CarImage / CarFeature / CarPricing / CarAvailability
Car -> CarDocument / CarInsurance / Maintenance / FuelLog / GpsDevice
Customer -> Booking (many)
Booking -> Car
Booking -> Payment (many)
Payment -> Refund (many)
Booking -> Invoice (many)
Booking -> TripHistory (1:1) -> TripPhoto / TripDamage (many)
Wallet -> WalletTransaction (many)
Coupon -> CouponUsage (many)
User -> Notification (many)
User -> SupportTicket (many) -> SupportMessage (many)
User -> AuditLog / ActivityLog (many)
