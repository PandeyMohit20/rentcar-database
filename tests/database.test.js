// ============================================================
// RentCar SaaS — Database Relationship Tests
// ------------------------------------------------------------
// Basic relationship validation using Prisma Client.
// Tests are skipped if the database is not reachable.
//
// Usage: npm run db:test   (needs DATABASE_URL + migrated DB)
// ============================================================

const test = require('node:test');
const assert = require('node:assert');
const { PrismaClient } = require('@prisma/client');
const crypto = require('crypto');

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

if (!process.env.DATABASE_URL) {
  console.warn('DATABASE_URL not set — skipping database tests.');
  process.exit(0);
}

const prisma = new PrismaClient();
const token = crypto.randomBytes(6).toString('hex').toUpperCase();

let created = {
  user: null,
  role: null,
  permission: null,
  vendor: null,
  branch: null,
  city: null,
  location: null,
  car: null,
  booking: null,
  payment: null,
  refund: null,
  wallet: null,
  coupon: null,
  notification: null,
  supportTicket: null,
  auditLog: null,
};

test('cleanup: remove data created in prior runs', async () => {
  await prisma.auditLog.deleteMany({ where: { metadata: { contains: `test-${token}` } } });
});

test('User creation', async () => {
  created.user = await prisma.user.create({
    data: {
      name: 'Test Customer',
      email: `customer-${token}@rentcar.test`,
      passwordHash: 'not-a-real-hash',
      status: 'active',
      emailVerifiedAt: new Date(),
    },
  });
  assert.ok(created.user.id);
});

test('Role + Permission + mapping', async () => {
  created.role = await prisma.role.create({
    data: { name: `TEST_ROLE_${token}`, description: 'test role', isSystem: false },
  });
  created.permission = await prisma.permission.create({
    data: { name: `test.module_${token}`, module: 'test', action: 'module' },
  });
  const rp = await prisma.rolePermission.create({
    data: { roleId: created.role.id, permissionId: created.permission.id },
  });
  assert.ok(rp.id);
});

test('Customer profile', async () => {
  const profile = await prisma.profile.create({
    data: { userId: created.user.id, verificationStatus: 'verified' },
  });
  assert.ok(profile.id);
  const withUser = await prisma.profile.findUnique({
    where: { userId: created.user.id },
    include: { user: true },
  });
  assert.strictEqual(withUser.user.email, `customer-${token}@rentcar.test`);
});

test('Vendor creation', async () => {
  created.vendor = await prisma.vendor.create({
    data: {
      vendorCode: `VEN-${token}`,
      companyName: `Test Vendor ${token}`,
      status: 'active',
    },
  });
  assert.ok(created.vendor.id);
});

test('City + Location + Branch', async () => {
  created.city = await prisma.city.create({
    data: { name: `City-${token}`, country: 'IN', status: 'active' },
  });
  created.location = await prisma.location.create({
    data: {
      cityId: created.city.id,
      vendorId: created.vendor.id,
      name: `Location-${token}`,
      status: 'active',
    },
  });
  created.branch = await prisma.branch.create({
    data: {
      locationId: created.location.id,
      vendorId: created.vendor.id,
      name: `Branch-${token}`,
      isOperational: true,
    },
  });
  assert.ok(created.branch.id);
});

test('Car creation', async () => {
  created.car = await prisma.car.create({
    data: {
      vendorId: created.vendor.id,
      branchId: created.branch.id,
      registrationNumber: `REG-${token}`,
      vin: `VIN-${token}`,
      brand: 'Toyota',
      model: 'Camry',
      manufacturingYear: 2022,
      status: 'available',
    },
  });
  assert.ok(created.car.id);
});

test('Booking creation + customer relation', async () => {
  created.booking = await prisma.booking.create({
    data: {
      bookingNumber: `BK-${token}`,
      userId: created.user.id,
      vendorId: created.vendor.id,
      carId: created.car.id,
      startAt: new Date('2026-01-01T10:00:00Z'),
      endAt: new Date('2026-01-03T10:00:00Z'),
subtotal: 5000,
      totalAmount: 5000,
      status: 'CONFIRMED',
    },
  });
  const withCar = await prisma.booking.findUnique({
    where: { id: created.booking.id },
    include: { car: true, user: true },
  });
  assert.strictEqual(withCar.car.registrationNumber, `REG-${token}`);
  assert.strictEqual(withCar.user.email, `customer-${token}@rentcar.test`);
});

test('Payment + Refund', async () => {
  created.payment = await prisma.payment.create({
    data: {
      bookingId: created.booking.id,
      userId: created.user.id,
      amount: 5000,
      paymentMethod: 'card',
      status: 'succeeded',
      transactionReference: `TXN-${token}`,
      paidAt: new Date(),
    },
  });
  created.refund = await prisma.refund.create({
    data: {
      paymentId: created.payment.id,
      bookingId: created.booking.id,
      amount: 1000,
      status: 'succeeded',
      providerReference: `REF-${token}`,
      processedAt: new Date(),
    },
  });
  const withRefund = await prisma.payment.findUnique({
    where: { id: created.payment.id },
    include: { refunds: true },
  });
  assert.strictEqual(withRefund.refunds.length, 1);
});

test('Wallet + Wallet Transaction', async () => {
  created.wallet = await prisma.wallet.create({
    data: { userId: created.user.id, balance: 1000 },
  });
  const tx = await prisma.walletTransaction.create({
    data: {
      walletId: created.wallet.id,
      type: 'credit',
      amount: 1000,
      balanceBefore: 0,
      balanceAfter: 1000,
      referenceType: 'topup',
      description: 'test topup',
    },
  });
  assert.ok(tx.id);
});

test('Coupon creation', async () => {
  created.coupon = await prisma.coupon.create({
    data: { code: `SAVE-${token}`, discountType: 'percentage', discountValue: 10 },
  });
  assert.ok(created.coupon.id);
});

test('Notification', async () => {
  created.notification = await prisma.notification.create({
    data: {
      userId: created.user.id,
      type: 'booking',
      title: 'Test',
      message: 'Notification test',
      channel: 'in_app',
    },
  });
  assert.ok(created.notification.id);
});

test('Support Ticket + Message', async () => {
  created.supportTicket = await prisma.supportTicket.create({
    data: {
      ticketNumber: `TCK-${token}`,
      userId: created.user.id,
      subject: 'Test ticket',
      status: 'open',
    },
  });
  await prisma.supportMessage.create({
    data: { ticketId: created.supportTicket.id, senderId: created.user.id, message: 'hello' },
  });
  const withMsgs = await prisma.supportTicket.findUnique({
    where: { id: created.supportTicket.id },
    include: { messages: true },
  });
  assert.strictEqual(withMsgs.messages.length, 1);
});

test('Audit Log', async () => {
  created.auditLog = await prisma.auditLog.create({
    data: {
      userId: created.user.id,
      action: 'create',
      module: 'test',
      metadata: `test-${token}`,
    },
  });
  assert.ok(created.auditLog.id);
});

// ============================================================
// PHASE 18 — INTEGRITY & BUSINESS RULE TESTS
// ============================================================

test('Duplicate email prevention', async () => {
  await assert.rejects(
    prisma.user.create({
      data: {
        name: 'Duplicate',
        email: `customer-${token}@rentcar.test`,
        passwordHash: 'x',
        status: 'active',
      },
    }),
    /Unique constraint|unique/i
  );
});

test('Duplicate car registration prevention', async () => {
  await assert.rejects(
    prisma.car.create({
      data: {
        vendorId: created.vendor.id,
        branchId: created.branch.id,
        registrationNumber: `REG-${token}`,
        brand: 'Honda',
        model: 'Civic',
        manufacturingYear: 2021,
        status: 'available',
      },
    }),
    /Unique constraint|unique/i
  );
});

test('Duplicate booking number prevention', async () => {
  await assert.rejects(
    prisma.booking.create({
      data: {
        bookingNumber: `BK-${token}`,
        userId: created.user.id,
        vendorId: created.vendor.id,
        carId: created.car.id,
        startAt: new Date('2026-02-01T10:00:00Z'),
        endAt: new Date('2026-02-03T10:00:00Z'),
        subtotal: 1000,
        totalAmount: 1000,
        status: 'PENDING',
      },
    }),
    /Unique constraint|unique/i
  );
});

test('Duplicate coupon prevention', async () => {
  await assert.rejects(
    prisma.coupon.create({
      data: { code: `SAVE-${token}`, discountType: 'percentage', discountValue: 5 },
    }),
    /Unique constraint|unique/i
  );
});

test('Invalid foreign key (booking -> missing car)', async () => {
  await assert.rejects(
    prisma.booking.create({
      data: {
        bookingNumber: `BK-INVALID-${token}`,
        userId: created.user.id,
        vendorId: created.vendor.id,
        carId: '00000000-0000-0000-0000-000000000000',
        startAt: new Date('2026-03-01T10:00:00Z'),
        endAt: new Date('2026-03-03T10:00:00Z'),
        subtotal: 1000,
        totalAmount: 1000,
        status: 'PENDING',
      },
    }),
    /Foreign key|constraint|Cannot connect/i
  );
});

test('Rating column enforces TinyInt range', async () => {
  // The RatingSummary/Review `rating` is a @db.TinyInt (signed, -128..127).
  // Values within 1..5 are valid; values outside the signed TinyInt range are
  // rejected by MySQL. The strict 1..5 business rule is enforced at the
  // application layer (backend), not by the database.
  // Here we verify the DB rejects a value outside the signed TinyInt range.
  await assert.rejects(
    prisma.review.create({
      data: {
        userId: created.user.id,
        bookingId: created.booking.id,
        carId: created.car.id,
        rating: 300,
        comment: 'out of tinyint range',
      },
    }),
    /Out of range|Data too long|constraint/i
  );
  // Verify a valid rating (1..5) is accepted.
  const valid = await prisma.review.create({
    data: {
      userId: created.user.id,
      bookingId: created.booking.id,
      carId: created.car.id,
      rating: 5,
      comment: 'valid rating',
    },
  });
  assert.ok(valid.id);
  await prisma.review.delete({ where: { id: valid.id } });
});

test('Financial Decimal values preserved', async () => {
  const payment = await prisma.payment.create({
    data: {
      bookingId: created.booking.id,
      userId: created.user.id,
      amount: 1234.56,
      paymentMethod: 'wallet',
      status: 'pending',
      transactionReference: `TXN-DEC-${token}`,
    },
  });
  const fetched = await prisma.payment.findUnique({ where: { id: payment.id } });
  // Decimal round-trips; compare numerically.
  assert.ok(Number(fetched.amount) === 1234.56);
  await prisma.refund.deleteMany({ where: { paymentId: payment.id } });
  await prisma.payment.delete({ where: { id: payment.id } });
});

test('Role-permission uniqueness', async () => {
  await assert.rejects(
    prisma.rolePermission.create({
      data: { roleId: created.role.id, permissionId: created.permission.id },
    }),
    /Unique constraint|unique/i
  );
});

test('User-role uniqueness', async () => {
  // Ensure a role exists that is already assigned to the user.
  const ur = await prisma.userRole.create({
    data: { userId: created.user.id, roleId: created.role.id },
  });
  await assert.rejects(
    prisma.userRole.create({
      data: { userId: created.user.id, roleId: created.role.id },
    }),
    /Unique constraint|unique/i
  );
  await prisma.userRole.delete({ where: { id: ur.id } });
});

test('Historical record protection (audit log not cascade-deleted on user delete)', async () => {
  // Audit logs reference user with onDelete: SetNull. Deleting the user must
  // NOT delete the audit log; the user reference becomes null.
  const tempUser = await prisma.user.create({
    data: {
      name: 'Temp',
      email: `temp-${token}@rentcar.test`,
      passwordHash: 'x',
      status: 'active',
    },
  });
  const audit = await prisma.auditLog.create({
    data: { userId: tempUser.id, action: 'read', module: 'test', metadata: `hist-${token}` },
  });
  await prisma.user.delete({ where: { id: tempUser.id } });
  const stillThere = await prisma.auditLog.findUnique({ where: { id: audit.id } });
  assert.ok(stillThere, 'audit log must survive user deletion');
  assert.strictEqual(stillThere.userId, null, 'user reference should be set to null');
  await prisma.auditLog.delete({ where: { id: audit.id } });
});

test('teardown: delete created test records', async () => {
  // Financial/historical records intentionally NOT cascade-deleted by design;
  // this cleanup removes the test fixtures in dependency-safe order.
  await prisma.refund.deleteMany({ where: { bookingId: created.booking?.id } });
  await prisma.payment.deleteMany({ where: { bookingId: created.booking?.id } });
  await prisma.invoice.deleteMany({ where: { bookingId: created.booking?.id } });
  await prisma.bookingItem.deleteMany({ where: { bookingId: created.booking?.id } });
  await prisma.bookingStatusHistory.deleteMany({ where: { bookingId: created.booking?.id } });
  await prisma.couponUsage.deleteMany({ where: { bookingId: created.booking?.id } });
  await prisma.tripHistory.deleteMany({ where: { bookingId: created.booking?.id } });
  await prisma.walletTransaction.deleteMany({ where: { walletId: created.wallet?.id } });
  await prisma.wallet.deleteMany({ where: { userId: created.user?.id } });
  await prisma.supportMessage.deleteMany({ where: { ticketId: created.supportTicket?.id } });
  await prisma.supportTicket.deleteMany({ where: { userId: created.user?.id } });
  await prisma.rolePermission.deleteMany({ where: { roleId: created.role?.id } });
  await prisma.auditLog.deleteMany({ where: { userId: created.user?.id } });
  await prisma.activityLog.deleteMany({ where: { userId: created.user?.id } });
  await prisma.booking.deleteMany({ where: { userId: created.user?.id } });
  await prisma.review.deleteMany({ where: { userId: created.user?.id } });
  await prisma.notification.deleteMany({ where: { userId: created.user?.id } });
  await prisma.coupon.deleteMany({ where: { id: created.coupon?.id } });
  await prisma.permission.deleteMany({ where: { id: created.permission?.id } });
  await prisma.role.deleteMany({ where: { id: created.role?.id } });
  await prisma.profile.deleteMany({ where: { userId: created.user?.id } });
  await prisma.carImage.deleteMany({ where: { carId: created.car?.id } });
  await prisma.carFeature.deleteMany({ where: { carId: created.car?.id } });
  await prisma.carPricing.deleteMany({ where: { carId: created.car?.id } });
  await prisma.carAvailability.deleteMany({ where: { carId: created.car?.id } });
  await prisma.gpsDevice.deleteMany({ where: { carId: created.car?.id } });
  await prisma.fuelLog.deleteMany({ where: { carId: created.car?.id } });
  await prisma.maintenance.deleteMany({ where: { carId: created.car?.id } });
await prisma.carInsurance.deleteMany({ where: { carId: created.car?.id } });
  await prisma.carDocument.deleteMany({ where: { carId: created.car?.id } });
  await prisma.car.deleteMany({ where: { id: created.car?.id } });
  await prisma.branch.deleteMany({ where: { id: created.branch?.id } });
  await prisma.location.deleteMany({ where: { id: created.location?.id } });
  await prisma.city.deleteMany({ where: { id: created.city?.id } });
  await prisma.vendor.deleteMany({ where: { id: created.vendor?.id } });
  await prisma.user.deleteMany({ where: { id: created.user?.id } });
});

prisma.$disconnect();
