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
