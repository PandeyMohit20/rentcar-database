# RentCar Database — Naming Conventions

## Models

- **Singular PascalCase** model names: `User`, `Car`, `Booking`, `Invoice`.
- Models map to **snake_case plural** table names via `@@map()`:
  `users`, `cars`, `bookings`, `invoices`.
- Join tables use `_` between entities: `user_roles`, `role_permissions`,
  `coupon_usage`.

## Fields

- **camelCase** in Prisma (e.g., `bookingNumber`, `totalAmount`).
- **snake_case** in MySQL via `@map()` (e.g., `booking_number`,
  `total_amount`).
- Boolean markers prefixed with `is`/`has`: `isActive`, `isDefault`,
  `isPrimary`, `isDeleted`, `isOperational`, `isSystem`, `isPublic`, `isStaff`.
- Foreign keys: `<parent>Id` (e.g., `userId`, `carId`, `vendorId`).
- Money fields: descriptive (`subtotal`, `tax`, `discount`, `securityDeposit`,
  `unitPrice`).
- Currency: `currencyCode` (ISO 4217).

## Indexes

- Prisma auto-generates MySQL index names from the directive
  (e.g., `bookings_user_id_idx`, `users_email_key`).
- Composite indexes follow `@@index([a, b])` ordering by query selectivity.

## Migrations

- Migration names: `snake_case` or `kebab-case` descriptive
  (e.g., `initial_schema`, `add_car_insurance`).
- One logical change per migration where practical.
- Migrations are created only inside `rentcar-database`.

## Foreign Keys

- Prisma derives FK constraint names from the fields
  (e.g., `bookings_user_id_fkey`).
- Relation names are used only when a model has multiple relations to the same
  target (e.g., `SupportTicket` → `TicketReporter` / `TicketAssignee`,
  `TripExtension` → `ExtensionRequester` / `ExtensionApprover`).

## Enums

- PascalCase enum names (`BookingStatusEnum`, `PaymentStatusEnum`).
- Lowercase enum values (`active`, `pending`).
- Booking statuses use uppercase values to match domain constants
  (`PENDING`, `CONFIRMED`, `ACTIVE`, `COMPLETED`, `CANCELLED`, `EXPIRED`,
  `REJECTED`).

## Timestamps

- `createdAt`, `updatedAt`, `deletedAt` (camelCase in Prisma, snake_case in DB).
- All stored in UTC.
