# RentCar Database — Constraints

## Primary Keys

Every model uses `String @id @default(uuid()) @db.VarChar(36)` (UUID v4).

## Foreign Keys

All FK edges use `Restrict` or `SetNull` on critical/historical records and
`Cascade` only for owned composite data (e.g., car image/feature/pricing
children).

| Child → Parent              | onDelete |
| --------------------------- | -------- |
| `Booking.user/car/vendor`   | Restrict |
| `Payment.booking/user`      | Restrict |
| `Refund.payment/booking`    | Restrict |
| `WalletTransaction.wallet`  | Restrict |
| `Invoice.*`                 | Restrict |
| `CouponUsage.*`             | Restrict |
| `TripHistory.booking`       | Restrict |
| `TripExtension.booking`     | Restrict |
| `Review.user/booking`       | Restrict/SetNull |
| `AuditLog.user`             | SetNull  |
| `ActivityLog.user`          | SetNull  |
| `SupportTicket.user/assignee` | Restrict/SetNull |
| `Car` children              | Cascade  |
| `UserRole`/`RolePermission` | Cascade  |

## Unique Constraints

| Model       | Unique field(s)                          |
| ----------- | ---------------------------------------- |
| `User`      | `email`                                  |
| `Role`      | `name`                                   |
| `Permission`| `name`, `@@unique([module, action])`     |
| `UserRole`  | `@@unique([userId, roleId])`             |
| `RolePermission` | `@@unique([roleId, permissionId])`  |
| `RefreshToken` | `tokenHash`                          |
| `Session`   | `sessionTokenHash`                       |
| `Profile`   | `userId`                                 |
| `Vendor`    | `vendorCode`                             |
| `City`      | `code`                                   |
| `Car`       | `registrationNumber`, `vin`              |
| `CarFeature`| `@@unique([carId, name])`                |
| `CarAvailability` | `@@unique([carId, date])`         |
| `GpsDevice` | `deviceId`                               |
| `Booking`   | `bookingNumber`                          |
| `TripHistory` | `bookingId`                            |
| `Payment`   | `transactionReference`                   |
| `Refund`    | `providerReference`                      |
| `Wallet`    | `userId`                                 |
| `Coupon`    | `code`                                   |
| `CouponUsage`| `@@unique([couponId, bookingId])`       |
| `Invoice`   | `invoiceNumber`                          |
| `Review`    | `@@unique([bookingId, carId])`           |
| `RatingSummary` | `carId`, `vendorId`                  |
| `SupportTicket` | `ticketNumber`                       |
| `Setting`   | `key`                                    |
| `DailyMetric` | `metricDate`                           |

## Check Constraints

MySQL 8.0.16+ supports CHECK. Prisma enforces enum-based columns via MySQL
`ENUM` types. Additional complex business checks (e.g., `endAt > startAt`,
`balanceAfter >= 0`) are intentionally enforced at the application layer to
preserve flexibility and are documented here as future work.

## Soft Delete

`deletedAt` + `isDeleted` on master entities only (see `database-architecture.md`).
