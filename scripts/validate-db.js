#!/usr/bin/env node
// ============================================================
// RentCar SaaS — Database Validation Script
// ------------------------------------------------------------
// Usage: node scripts/validate-db.js
//
// Verifies:
//   1. DATABASE_URL exists
//   2. Prisma Client generated and can initialize
//   3. Database connection works
//   4. Expected tables can be queried
//
// Exit code 0 => success. Non-zero => failure.
// ============================================================

process.env.NODE_ENV = process.env.NODE_ENV || 'development';
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const { PrismaClient } = require('@prisma/client');

// Optional argument: --warn-dangerous-reset
const args = process.argv.slice(2);
const warnDangerousReset = args.includes('--warn-dangerous-reset');

const EXPECTED_TABLES = [
  'users', 'roles', 'permissions', 'user_roles', 'role_permissions',
  'refresh_tokens', 'sessions', 'otp', 'profiles', 'addresses',
  'vendors', 'vendor_documents', 'vendor_bank_accounts',
  'cities', 'locations', 'branches',
  'cars', 'car_images', 'car_features', 'car_pricing', 'car_availability',
  'car_documents', 'car_insurance', 'maintenance', 'fuel_logs', 'gps_devices',
  'bookings', 'booking_items', 'booking_status_history',
  'trip_history', 'trip_extensions', 'trip_photos', 'trip_damage',
  'payments', 'refunds', 'wallets', 'wallet_transactions',
  'coupons', 'coupon_usage', 'invoices',
  'reviews', 'rating_summaries',
  'notifications', 'support_tickets', 'support_messages',
  'settings', 'activity_logs', 'audit_logs', 'reports', 'daily_metrics',
];

// Critical indexes that must exist for high-frequency query patterns.
// Format: [table, indexName]
const EXPECTED_INDEXES = [
  ['users', 'users_email_key'],
  ['users', 'users_phone_idx'],
  ['users', 'users_status_idx'],
  ['cars', 'cars_registration_number_key'],
  ['cars', 'cars_vendor_id_idx'],
  ['cars', 'cars_branch_id_idx'],
  ['cars', 'cars_status_idx'],
  ['car_availability', 'car_availability_car_id_date_key'],
  ['bookings', 'bookings_booking_number_key'],
  ['bookings', 'bookings_user_id_idx'],
  ['bookings', 'bookings_car_id_idx'],
  ['bookings', 'bookings_vendor_id_idx'],
  ['bookings', 'bookings_status_idx'],
  ['bookings', 'bookings_start_at_idx'],
  ['bookings', 'bookings_end_at_idx'],
  ['payments', 'payments_booking_id_idx'],
  ['payments', 'payments_status_idx'],
  ['refunds', 'refunds_payment_id_idx'],
  ['wallet_transactions', 'wallet_transactions_wallet_id_idx'],
  ['notifications', 'notifications_user_id_idx'],
  ['notifications', 'notifications_user_id_read_at_idx'],
  ['support_tickets', 'support_tickets_user_id_idx'],
  ['support_tickets', 'support_tickets_status_idx'],
  ['audit_logs', 'audit_logs_user_id_idx'],
  ['audit_logs', 'audit_logs_created_at_idx'],
  ['audit_logs', 'audit_logs_entity_entity_id_idx'],
  ['coupons', 'coupons_code_key'],
  ['invoices', 'invoices_invoice_number_key'],
  ['user_roles', 'user_roles_user_id_role_id_key'],
  ['role_permissions', 'role_permissions_role_id_permission_id_key'],
  ['car_pricing', 'car_pricing_effective_from_effective_to_idx'],
  ['car_availability', 'car_availability_date_status_idx'],
  ['support_tickets', 'support_tickets_assigned_to_status_idx'],
  ['notifications', 'notifications_status_created_at_idx'],
];

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  const icon = ok ? 'PASS' : 'FAIL';
  console.log(`  [${icon}] ${name}${detail ? ` — ${detail}` : ''}`);
}

async function main() {
  console.log('==============================================');
  console.log('RentCar Database Validation');
  console.log('==============================================\n');

  // 1. DATABASE_URL exists
  if (!process.env.DATABASE_URL) {
    check('DATABASE_URL exists', false, 'DATABASE_URL not set. Copy .env.example to .env.');
    finish(1);
    return;
  }
  check('DATABASE_URL exists', true, 'found in environment/.env');

  // 2. Prisma Client initialize
  let prisma;
  try {
    prisma = new PrismaClient();
    check('Prisma Client initialize', true);
  } catch (err) {
    check('Prisma Client initialize', false, err.message);
    finish(1);
    return;
  }

  // 3. Database connection
  try {
    await prisma.$queryRaw`SELECT 1`;
    check('Database connection', true, 'connected');
  } catch (err) {
    check('Database connection', false, err.message);
    await prisma.$disconnect();
    finish(1);
    return;
  }

  // 4. Expected tables query
  let missing = 0;
  for (const table of EXPECTED_TABLES) {
    try {
      await prisma.$queryRawUnsafe(`SELECT 1 FROM \`${table}\` LIMIT 1`);
      check(`Table ${table}`, true);
    } catch (err) {
      check(`Table ${table}`, false, err.message.split('\n')[0]);
      missing++;
    }
  }

  // Seed sanity
  try {
    const roleCount = await prisma.role.count();
    const permCount = await prisma.permission.count();
    check('Seed sanity (roles)', roleCount > 0, `${roleCount} roles`);
    check('Seed sanity (permissions)', permCount > 0, `${permCount} permissions`);
  } catch (err) {
    check('Seed sanity', false, err.message);
    missing++;
  }

  // 5. Required indexes exist (query INFORMATION_SCHEMA.STATISTICS)
  try {
    const indexRows = await prisma.$queryRawUnsafe(
      `SELECT TABLE_NAME, INDEX_NAME FROM INFORMATION_SCHEMA.STATISTICS
       WHERE TABLE_SCHEMA = DATABASE()`
    );
    const present = new Set(indexRows.map((r) => `${r.TABLE_NAME}.${r.INDEX_NAME}`));
    for (const [table, index] of EXPECTED_INDEXES) {
      const key = `${table}.${index}`;
      const ok = present.has(key);
      check(`Index ${table}.${index}`, ok);
      if (!ok) missing++;
    }
  } catch (err) {
    check('Index verification query', false, err.message.split('\n')[0]);
    missing++;
  }

  if (warnDangerousReset) {
    console.log('\n⚠️  DANGEROUS OPERATION: db:reset is DEVELOPMENT-ONLY.');
    console.log('    NEVER run this against production.');
  }

  console.log('\n==============================================');
  const total = results.length;
  const passed = results.filter((r) => r.ok).length;
  console.log(`Result: ${passed}/${total} checks passed.`);
  if (missing > 0) {
    console.log(`FAILED: ${missing} table/check failures.`);
  } else {
    console.log('SUCCESS: Database is valid.');
  }
  console.log('==============================================\n');

  await prisma.$disconnect();
  finish(missing > 0 ? 1 : 0);
}

function finish(code) {
  process.exitCode = code;
  if (code !== 0) process.exit(code);
}

main();
