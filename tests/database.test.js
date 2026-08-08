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
