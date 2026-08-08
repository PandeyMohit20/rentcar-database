# RentCar Database — Indexes

All indexes are defined in `prisma/schema.prisma` via `@@index` / `@@unique`
and materialized by Prisma Migrate. Composite indexes are used for
multi-column lookups.

> Full-text / configurable indexes that cannot be expressed in Prisma would be
> documented under `mysql/indexes/` as exceptional manual SQL.

## Why Indexes

| Index                                 | Why it exists                                                    |
| ------------------------------------- | ---------------------------------------------------------------- |
| `users.email` (unique)                | Login by email; enforced uniqueness.                             |
| `users.phone`                         | Login / lookup by phone.                                         |
| `users.status`                        | Filter active/suspended users at scale.                          |
| `sessions.userId`                     | Load sessions for a user quickly.                                |
| `sessions.expiresAt`                  | Prune expired sessions.                                          |
| `refreshTokens.userId`                | Find refresh tokens for a user.                                  |
| `vendors.status` / `verificationStatus` | Vendor onboarding & filtering pipelines.                       |
| `cars.vendorId`                       | Fleet listing per vendor.                                        |
| `cars.branchId`                       | Fleet listing per branch.                                        |
| `cars.status`                         | Availability queries by status.                                  |
| `cars.registrationNumber` / `vin` (unique) | Lookup + uniqueness enforcement.                             |
| `car_availability.carId` / `date`     | Availability calendar lookups.                                   |
| `bookings.bookingNumber` (unique)     | Customer/ops lookup by booking number.                           |
| `bookings.userId` / `carId` / `vendorId` | Customer, fleet, and vendor booking drilling.                  |
| `bookings.status` / `paymentStatus`   | Operational queues and payment reconciliation.                   |
| `bookings.startAt` / `endAt`          | Calendar/overlap and reporting queries.                          |
| `payments.bookingId` / `status`       | Payment reconciliation and refund workflows.                     |
| `refunds.paymentId`                   | Refund lookup by payment.                                        |
| `walletTransactions.walletId`         | Wallet ledger traversal.                                         |
| `walletTransactions[referenceType, referenceId]` | Link wallet tx to source entity.                     |
| `notifications.userId`                | User notification inbox.                                         |
| `notifications[userId, readAt]`       | Unread indicator queries.                                        |
| `supportTickets.userId` / `status` / `priority` | Support queues.                                       |
| `auditLogs.userId` / `createdAt`      | Audit trail filtering and time-ordered queries.                  |
| `activityLogs.userId` / `module` / `createdAt` | Operational activity analytics.                      |
| `coupons.status` / `[startDate, endDate]` | Coupon validity windows.                                      |
| `invoices.status` / `invoiceDate`     | Billing and AR reporting.                                        |
| `car_pricing[carId, status]`          | Active pricing lookup.                                           |
| `cities[name, country]`               | City search.                                                     |
| `locations[latitude, longitude]`      | Proximity search.                                                |

## Composite Indexes

Defined in schema:

- `@@unique([module, action])` on `Permission`
- `@@unique([userId, roleId])` on `UserRole`
- `@@unique([roleId, permissionId])` on `RolePermission`
- `@@unique([carId, name])` on `CarFeature`
- `@@unique([carId, date])` on `CarAvailability`
- `@@unique([bookingId, carId])` on `Review`
- `@@unique([couponId, bookingId])` on `CouponUsage`
- `@@unique([carId])` on `RatingSummary`
- `@@unique([metricDate])` on `DailyMetric`
