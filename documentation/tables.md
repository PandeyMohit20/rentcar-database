# RentCar Database — Tables

This document catalogs every Prisma model (table). PK = primary key (UUID v4,
`VARCHAR(36)` unless noted). FK = foreign key. All timestamps are UTC.

---

## Identity & Access

### `users`
- **Purpose:** Platform users (customers, admins, staff).
- **PK:** `id`
- **Columns:** `name`, `email` (unique), `phone` (idx), `passwordHash`,
  `status`, `emailVerifiedAt`, `lastLoginAt`, `isDeleted`, `deletedAt`,
  `createdAt`, `updatedAt`.
- **Relations:** profile (1:1), addresses, roles (M:N via user_roles),
  refreshTokens, sessions, otps, notifications, supportTickets, activity/audit
  logs, wallet.
- **Indexes:** phone, status, emailVerifiedAt, deletedAt.
- **Constraints:** `email` unique.
- **Business:** Password never stored plaintext.

### `roles`
- **Purpose:** Named permission groups (system + custom).
- **PK:** `id`
- **Columns:** `name` (unique), `description`, `isSystem`, `isActive`, `status`.
- **Relations:** users (M:N), permissions (M:N via role_permissions).
- **Constraints:** `name` unique.

### `permissions`
- **Purpose:** Granular `module.action` permissions.
- **PK:** `id`
- **Columns:** `name` (unique), `description`, `module`, `action`.
- **Relations:** roles (M:N).
- **Indexes:** module.
- **Constraints:** `name` unique; `@@unique([module, action])`.

### `user_roles`
- **Purpose:** Join table User ↔ Role.
- **PK:** `id`
- **Columns:** `userId`, `roleId`, `createdAt`.
- **Constraints:** `@@unique([userId, roleId])`.

### `role_permissions`
- **Purpose:** Join table Role ↔ Permission.
- **PK:** `id`
- **Columns:** `roleId`, `permissionId`, `createdAt`.
- **Constraints:** `@@unique([roleId, permissionId])`.

### `refresh_tokens`
- **Purpose:** Refresh token lifecycle.
- **PK:** `id`
- **Columns:** `userId`, `tokenHash` (unique), `expiresAt`, `revokedAt`,
  `createdAt`.
- **Indexes:** userId, expiresAt.

### `sessions`
- **Purpose:** Active user sessions.
- **PK:** `id`
- **Columns:** `userId`, `sessionTokenHash` (unique), `expiresAt`,
  `lastActiveAt`, `ipAddress`, `userAgent`, `deviceSource`, `revokedAt`.
- **Indexes:** userId, expiresAt, lastActiveAt.

### `otp`
- **Purpose:** One-time passwords (stored hashed).
- **PK:** `id`
- **Columns:** `userId`, `purpose`, `codeHash`, `expiresAt`, `verifiedAt`,
  `attemptCount`.
- **Indexes:** [userId, purpose], expiresAt.

### `profiles`
- **Purpose:** Extended user profile.
- **PK:** `id`
- **Columns:** `userId` (unique), `dateOfBirth`, `gender`, `profileImage`,
  `verificationStatus`, `bio`, timestamps.
- **Constraints:** `userId` unique (1:1).

### `addresses`
- **Purpose:** User addresses.
- **PK:** `id`
- **Columns:** `userId`, `addressLine1`, `addressLine2`, `city`, `state`,
  `country`, `postalCode`, `latitude`, `longitude`, `addressType`, `isDefault`.
- **Indexes:** userId, city.

---

## Vendors

### `vendors`
- **Purpose:** Vendor (fleet owner) companies.
- **PK:** `id`
- **Columns:** `vendorCode` (unique), `companyName`, `legalName`, `email`
  (idx), `phone`, `website`, `taxId`, `gstin`, `verificationStatus`,
  `commissionRate` (Decimal), `status`, `isDeleted`, `deletedAt`.
- **Indexes:** status, verificationStatus, isDeleted, companyName.
- **Constraints:** `vendorCode` unique.

### `vendor_documents`
- **Purpose:** Vendor verification documents.
- **PK:** `id`
- **Columns:** `vendorId`, `documentType`, `documentUrl`, `status`, `issuedAt`,
  `expiresAt`, `remarks`, timestamps.
- **Indexes:** vendorId, status.

### `vendor_bank_accounts`
- **Purpose:** Vendor settlement bank accounts.
- **PK:** `id`
- **Columns:** `vendorId`, `accountHolder`, `bankName`, `accountNumber`,
  `ifscCode`, `swiftCode`, `currencyCode`, `isDefault`, `status`.
- **Indexes:** vendorId.
- **Money:** account numbers are identifiers, not money; no Decimal here.

---

## Geography

### `cities`
- **Purpose:** Supported cities.
- **PK:** `id`
- **Columns:** `name`, `state`, `country`, `code` (unique), `latitude`,
  `longitude`, `status`, `isDeleted`, `deletedAt`.
- **Indexes:** [name, country], status.

### `locations`
- **Purpose:** Physical locations (pickup/dropoff).
- **PK:** `id`
- **Columns:** `cityId`, `vendorId`, `name`, `address`, `latitude`, `longitude`,
  `locationType`, `status`, `isDeleted`, `deletedAt`.
- **Indexes:** cityId, vendorId, status, [latitude, longitude].

### `branches`
- **Purpose:** Vendor branches at a location.
- **PK:** `id`
- **Columns:** `locationId`, `vendorId`, `name`, `address`, `phone`, `email`,
  `city`, `isOperational`, `status`, `isDeleted`, `deletedAt`.
- **Indexes:** locationId, vendorId, isOperational.

---

## Fleet

### `cars`
- **Purpose:** A bookable vehicle.
- **PK:** `id`
- **Columns:** `vendorId`, `branchId`, `registrationNumber` (unique), `vin`
  (unique), `brand`, `model`, `variant`, `manufacturingYear`, `fuelType`,
  `transmission`, `seatingCapacity`, `status`, `odometer`, timestamps,
  `isDeleted`, `deletedAt`.
- **Indexes:** vendorId, branchId, status, [brand, model], manufacturingYear,
  isDeleted.
- **Constraints:** `registrationNumber` unique; `vin` unique.

### `car_images`
- **Purpose:** Car photo gallery.
- **PK:** `id`
- **Columns:** `carId`, `imageUrl`, `sortOrder`, `isPrimary`, `altText`.
- **Indexes:** carId.

### `car_features`
- **Purpose:** Features per car (AC, GPS, Bluetooth, Airbags, Child Seat,
  Sunroof, Cruise Control, ...).
- **PK:** `id`
- **Columns:** `carId`, `name`, `iconKey`.
- **Constraints:** `@@unique([carId, name])`.

### `car_pricing`
- **Purpose:** Price plans for a car.
- **PK:** `id`
- **Columns:** `carId`, `hourlyPrice`, `dailyPrice`, `weeklyPrice`,
  `monthlyPrice`, `extraHourPrice`, `extraKmPrice`, `securityDeposit`,
  `currencyCode`, `effectiveFrom`, `effectiveTo`, `status`.
- **Money:** all Decimal.
- **Indexes:** [carId, status].

### `car_availability`
- **Purpose:** Date-based availability.
- **PK:** `id`
- **Columns:** `carId`, `date`, `startTime`, `endTime`, `status`, `reason`.
- **Constraints:** `@@unique([carId, date])`.
- **Indexes:** carId, date, status.

### `car_documents`
- **Purpose:** Registration, permit, fitness, pollution docs.
- **PK:** `id`
- **Columns:** `carId`, `documentType`, `documentUrl`, `issueDate`, `expiryDate`,
  `verificationStatus`.
- **Indexes:** carId, documentType.

### `car_insurance`
- **Purpose:** Insurance policies.
- **PK:** `id`
- **Columns:** `carId`, `provider`, `policyNumber`, `coverageType`, `startDate`,
  `expiryDate`, `documentUrl`, `status`.
- **Indexes:** carId, expiryDate.

### `maintenance`
- **Purpose:** Maintenance records.
- **PK:** `id`
- **Columns:** `carId`, `maintenanceType`, `description`, `scheduledAt`,
  `startedAt`, `completedAt`, `cost` (Decimal), `currencyCode`, `odometer`,
  `status`.
- **Indexes:** carId, status, scheduledAt.

### `fuel_logs`
- **Purpose:** Fuel fill-ups.
- **PK:** `id`
- **Columns:** `carId`, `fuelType`, `quantity`, `cost` (Decimal),
  `currencyCode`, `odometer`, `recordedAt`, `createdBy`.
- **Indexes:** carId, recordedAt.

### `gps_devices`
- **Purpose:** GPS tracking devices.
- **PK:** `id`
- **Columns:** `carId`, `deviceId` (unique), `provider`, `status`,
  `lastLatitude`, `lastLongitude`, `lastSeenAt`.
- **Indexes:** carId, status.

---

## Bookings & Trips

### `bookings`
- **Purpose:** Core rental booking.
- **PK:** `id`
- **Columns:** `bookingNumber` (unique), `userId` (customer), `vendorId`,
  `carId`, `pickupLocationId`, `dropoffLocationId`, `startAt`, `endAt`,
  `subtotal`, `tax`, `discount`, `securityDeposit`, `totalAmount`,
  `currencyCode`, `status`, `paymentStatus`, `vendorCommision`.
- **Money:** all Decimal.
- **Indexes:** userId, carId, vendorId, status, paymentStatus, startAt,
  endAt, pickupLocationId, dropoffLocationId.
- **Constraints:** `bookingNumber` unique.

### `booking_items`
- **Purpose:** Line items for a booking.
- **PK:** `id`
- **Columns:** `bookingId`, `carId`, `itemType`, `quantity`, `unitPrice`,
  `currencyCode`, `subtotal` (Decimal).
- **Indexes:** bookingId, carId.

### `booking_status_history`
- **Purpose:** Immutable status transitions.
- **PK:** `id`
- **Columns:** `bookingId`, `fromStatus`, `toStatus`, `changedBy`, `reason`.
- **Indexes:** bookingId, toStatus.

### `trip_history`
- **Purpose:** Actual trip lifecycle for a booking.
- **PK:** `id`
- **Columns:** `bookingId` (unique), `startTime`, `endTime`, `startOdometer`,
  `endOdometer`, `startFuel`, `endFuel`, `distance`, `actualDistance`,
  `tripStatus`.
- **Indexes:** bookingId.
- **Constraints:** `bookingId` unique (1:1).

### `trip_extensions`
- **Purpose:** Requested/approved trip extensions.
- **PK:** `id`
- **Columns:** `bookingId`, `requestedBy`, `oldEndTime`, `newEndTime`,
  `additionalAmount` (Decimal), `currencyCode`, `status`, `approvedBy`.
- **Indexes:** bookingId, requestedBy, status.

### `trip_photos`
- **Purpose:** Photos captured during a trip.
- **PK:** `id`
- **Columns:** `tripId`, `photoType`, `imageUrl`, `capturedAt`, `uploadedBy`.
- **Indexes:** tripId.

### `trip_damage`
- **Purpose:** Damage reports.
- **PK:** `id`
- **Columns:** `tripId`, `damageType`, `description`, `amount` (Decimal),
  `currencyCode`, `photoUrl`, `status`, `reportedAt`.
- **Indexes:** tripId, status.

---

## Financials

### `payments`
- **Purpose:** Payments for bookings (append-only).
- **PK:** `id`
- **Columns:** `bookingId`, `userId`, `amount` (Decimal), `currencyCode`,
  `paymentMethod`, `provider`, `status`, `transactionReference` (unique),
  `paidAt`, `failedAt`, `failureReason`.
- **Indexes:** bookingId, userId, status, paidAt.
- **Constraints:** `transactionReference` unique.

### `refunds`
- **Purpose:** Refunds against payments (append-only).
- **PK:** `id`
- **Columns:** `paymentId`, `bookingId`, `amount` (Decimal), `currencyCode`,
  `reason`, `status`, `providerReference` (unique), `processedAt`.
- **Indexes:** paymentId, bookingId, status.

### `wallets`
- **Purpose:** Per-user wallet balance.
- **PK:** `id`
- **Columns:** `userId` (unique), `balance` (Decimal), `currencyCode`,
  `status`.
- **Constraints:** `userId` unique.

### `wallet_transactions`
- **Purpose:** Immutable wallet ledger.
- **PK:** `id`
- **Columns:** `walletId`, `type`, `amount`, `balanceBefore`, `balanceAfter`
  (all Decimal), `referenceType`, `referenceId`, `description`.
- **Indexes:** walletId, [referenceType, referenceId], createdAt.

### `coupons`
- **Purpose:** Discount coupons.
- **PK:** `id`
- **Columns:** `code` (unique), `discountType`, `discountValue` (Decimal),
  `minimumBookingAmount` (Decimal), `maximumDiscount` (Decimal), `startDate`,
  `endDate`, `usageLimit`, `perUserLimit`, `status`, `isDeleted`, `deletedAt`.
- **Indexes:** status, [startDate, endDate].

### `coupon_usage`
- **Purpose:** Coupon redemptions.
- **PK:** `id`
- **Columns:** `couponId`, `userId`, `bookingId`, `discountAmount` (Decimal),
  `usedAt`.
- **Constraints:** `@@unique([couponId, bookingId])`.
- **Indexes:** userId, [couponId, userId].

### `invoices`
- **Purpose:** Customer invoices (append-only).
- **PK:** `id`
- **Columns:** `invoiceNumber` (unique), `bookingId`, `userId`, `vendorId`,
  `subtotal`, `tax`, `discount`, `total` (all Decimal), `currencyCode`,
  `status`, `invoiceDate`, `dueDate`.
- **Indexes:** bookingId, userId, vendorId, status, invoiceDate.

---

## Reviews

### `reviews`
- **Purpose:** User reviews/ratings for cars.
- **PK:** `id`
- **Columns:** `userId`, `bookingId`, `carId`, `rating` (TinyInt), `comment`,
  `status`.
- **Constraints:** `@@unique([bookingId, carId])`.
- **Indexes:** carId, status.

### `rating_summaries`
- **Purpose:** Aggregated rating cache per car/vendor.
- **PK:** `id`
- **Columns:** `carId` (unique), `vendorId` (unique), `average` (Decimal),
  `count`.
- **Indexes:** average.

---

## Notifications & Support

### `notifications`
- **Purpose:** User notifications.
- **PK:** `id`
- **Columns:** `userId`, `type`, `title`, `message`, `channel`, `status`,
  `readAt`, `sentAt`.
- **Indexes:** userId, [userId, readAt], createdAt.

### `support_tickets`
- **Purpose:** Support requests.
- **PK:** `id`
- **Columns:** `ticketNumber` (unique), `userId`, `category`, `priority`,
  `subject`, `description`, `status`, `assignedTo`.
- **Indexes:** userId, assignedTo, status, priority, createdAt.

### `support_messages`
- **Purpose:** Messages within a ticket.
- **PK:** `id`
- **Columns:** `ticketId`, `senderId`, `message`, `attachmentUrl`, `isStaff`.
- **Indexes:** ticketId.

---

## System

### `settings`
- **Purpose:** Key/value platform settings.
- **PK:** `id`
- **Columns:** `key` (unique), `value`, `type`, `group`, `isPublic`, `isActive`.
- **Indexes:** group.
- **Security:** Never store secrets in generic settings.

### `activity_logs`
- **Purpose:** Non-audit operational activity.
- **PK:** `id`
- **Columns:** `userId`, `action`, `module`, `entity`, `entityId`, `metadata`
  (JSON string), `ipAddress`, `userAgent`.
- **Indexes:** userId, action, module, createdAt.

### `audit_logs`
- **Purpose:** Immutable audit trail.
- **PK:** `id`
- **Columns:** `userId`, `action`, `module`, `entity`, `entityId`, `result`,
  `metadata`, `requestId`, `ipAddress`, `userAgent`.
- **Indexes:** userId, action, module, createdAt.
- **Security:** Never delete audit logs.

### `reports`
- **Purpose:** Report metadata.
- **PK:** `id`
- **Columns:** `reportName`, `reportType`, `fromDate`, `toDate`, `status`,
  `statusMessage`, `fileUrl`, `createdBy`.
- **Indexes:** [reportType, fromDate, toDate], createdBy, status.

### `daily_metrics`
- **Purpose:** Analytics foundation (daily aggregates).
- **PK:** `id`
- **Columns:** `metricDate` (unique), `bookingsCount`, `revenueAmount`,
  `activeCars`, `totalTrips`, `totalDistance`, `newCustomers`,
  `utilizationRate`.
- **Indexes:** metricDate.

---

## Model Count

Total Prisma models: **50**.
