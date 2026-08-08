# Booking Concurrency & Double-Booking Protection

## Goal
Prevent the same car from being booked for overlapping time ranges, even under
concurrent requests.

## Guiding Principle
The database is the source of truth. **Double-booking protection must be enforced at the
database level** (plus a documented transaction strategy), not merely in application
code that can race.

## Approach

### 1. Indexed availability lookups
High-frequency booking queries are serviced by these indexes:
- `bookings_car_id_idx` on `bookings(car_id)`
- `bookings_start_at_idx` on `bookings(start_at)`
- `bookings_end_at_idx` on `bookings(end_at)`
- `cars_status_idx` on `cars(status)`

These allow efficient scans for overlapping bookings on a given car.

### 2. Transaction + selective locking (recommended strategy)
The application (backend, Phase 19+) should wrap booking creation in a transaction and
use a selective lock on the car row to serialize concurrent attempts:

```ts
await prisma.$transaction(async (tx) => {
  // Lock the car row for the duration of the transaction.
  const car = await tx.$queryRaw`
    SELECT id FROM cars WHERE id = ${carId} FOR UPDATE
  `;

  // Query for any overlapping *active* booking for this car.
  const overlap = await tx.booking.findFirst({
    where: {
      carId,
      status: { in: ['PENDING', 'CONFIRMED', 'ACTIVE'] },
      startAt: { lt: endAt },
      endAt: { gt: startAt },
    },
  });

  if (overlap) throw new Error('Car is not available for the requested period.');

  // Create the booking.
  return tx.booking.create({ data: { ... } });
});
```

`SELECT ... FOR UPDATE` on the car row serializes concurrent booking attempts for the same
car, making the overlap check-and-insert atomic.

### 3. Availability pre-check
In addition to booking overlap, the backend should check `car_availability` rows for the
requested date range and `cars.status = 'available'` before confirming.

### 4. Application-layer idempotency
- `bookings.bookingNumber` is unique, so a retried booking creation with the same number
  fails cleanly.
- The backend should generate booking numbers deterministically and handle the unique
  violation as an idempotent "already exists" response.

## What Phase 18 provides
- Correct indexes for overlap queries.
- Unique constraint on `bookings.bookingNumber` for idempotency.
- Documented transaction + `FOR UPDATE` strategy (implemented in the backend in a later
  phase).

## Notes
- MySQL with InnoDB (default) supports row-level locking, so `FOR UPDATE` on the car row
  is the recommended serialization mechanism.
- Do not rely solely on application-level checks; the database constraint + locking
  strategy is the authoritative guard.
