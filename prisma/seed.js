// ============================================================
// RentCar SaaS — Development Seed
// ------------------------------------------------------------
// Seeds system roles, permissions, role-permission mappings,
// and optional development data.
//
// SECURITY RULES:
//   - Never hardcode credentials.
//   - Demo admin is created ONLY from SEED_ADMIN_EMAIL /
//     SEED_ADMIN_PASSWORD environment variables.
//   - Passwords are always hashed (bcrypt-style via
//     crypto.scrypt). Never store plaintext.
// ============================================================

const { PrismaClient } = require('@prisma/client');
const crypto = require('crypto');
const prisma = new PrismaClient();

// Password hashing (development-grade, deterministic for demo).
// In production use bcrypt/argon2 in the backend.
function hashPassword(plain) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(plain, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

// System roles required by the platform.
const SYSTEM_ROLES = [
  { name: 'SUPER_ADMIN', description: 'Unrestricted platform super administrator (system).', isSystem: true },
  { name: 'PLATFORM_ADMIN', description: 'Platform-wide administrator.', isSystem: true },
  { name: 'OPERATIONS_MANAGER', description: 'Manages day-to-day operations.', isSystem: true },
  { name: 'FLEET_MANAGER', description: 'Manages fleet, cars and maintenance.', isSystem: true },
  { name: 'FINANCE_MANAGER', description: 'Manages payments, refunds, invoices and wallets.', isSystem: true },
  { name: 'SUPPORT_MANAGER', description: 'Manages support team and escalation.', isSystem: true },
  { name: 'VENDOR_MANAGER', description: 'Manages vendors, onboarding and verification.', isSystem: true },
  { name: 'ANALYST', description: 'Read-only analytics and reporting access.', isSystem: true },
  { name: 'SUPPORT_AGENT', description: 'Handles support tickets.', isSystem: true },
  { name: 'VIEWER', description: 'Read-only platform visibility.', isSystem: true },
];

// Permission templates: module -> actions.
const PERMISSION_MODULES = {
  users: ['view', 'create', 'update', 'delete'],
  roles: ['view', 'create', 'update', 'delete', 'assign'],
  permissions: ['view', 'assign'],
  bookings: ['view', 'create', 'update', 'cancel', 'confirm', 'reject'],
  cars: ['view', 'create', 'update', 'delete', 'manage'],
  vendors: ['view', 'create', 'update', 'verify', 'manage'],
  fleet: ['view', 'manage', 'maintenance'],
  locations: ['view', 'create', 'update', 'delete'],
  payments: ['view', 'create', 'refund', 'manage'],
  refunds: ['view', 'create', 'approve'],
  wallets: ['view', 'manage', 'adjust'],
  coupons: ['view', 'create', 'update', 'delete'],
  invoices: ['view', 'create', 'update', 'manage'],
  reports: ['view', 'generate', 'export'],
  analytics: ['view', 'export'],
  notifications: ['view', 'send', 'manage'],
  support: ['view', 'respond', 'manage', 'assign'],
  settings: ['view', 'update'],
  audit: ['view', 'export'],
  trips: ['view', 'manage', 'extend'],
  reviews: ['view', 'moderate'],
};

// Rough role -> permission mapping (module-level broad grants).
const ROLE_PERMISSION_MAP = {
  SUPER_ADMIN: Object.keys(PERMISSION_MODULES),
  PLATFORM_ADMIN: Object.keys(PERMISSION_MODULES),
  OPERATIONS_MANAGER: ['bookings', 'cars', 'fleet', 'locations', 'trips', 'reports', 'reviews', 'support'],
  FLEET_MANAGER: ['cars', 'fleet', 'locations', 'reports'],
  FINANCE_MANAGER: ['payments', 'refunds', 'wallets', 'invoices', 'coupons', 'reports', 'analytics'],
  SUPPORT_MANAGER: ['support', 'notifications', 'reports', 'reviews'],
  VENDOR_MANAGER: ['vendors', 'cars', 'locations', 'reports'],
  ANALYST: ['reports', 'analytics', 'audit'],
  SUPPORT_AGENT: ['support', 'notifications', 'bookings'],
  VIEWER: ['reports', 'bookings'],
};

async function seedRolesAndPermissions() {
  console.log('Seeding system roles...');
  const roles = {};
  for (const r of SYSTEM_ROLES) {
    roles[r.name] = await prisma.role.upsert({
      where: { name: r.name },
      update: { description: r.description, isSystem: r.isSystem },
      create: r,
    });
  }

  console.log('Seeding permissions...');
  const perms = {};
  for (const [module, actions] of Object.entries(PERMISSION_MODULES)) {
    for (const action of actions) {
      const name = `${module}.${action}`;
      perms[name] = await prisma.permission.upsert({
        where: { name },
        update: { module, action },
        create: { name, module, action, description: `${module} ${action} permission` },
      });
    }
  }

  console.log('Mapping role permissions...');
  for (const [roleName, modules] of Object.entries(ROLE_PERMISSION_MAP)) {
    const role = roles[roleName];
    for (const module of modules) {
      const actions = PERMISSION_MODULES[module] || [];
      for (const action of actions) {
        const perm = perms[`${module}.${action}`];
        if (!perm) continue;
        await prisma.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: role.id, permissionId: perm.id } },
          update: {},
          create: { roleId: role.id, permissionId: perm.id },
        });
      }
    }
  }

  return { roles, perms };
}

async function seedDemoAdmin() {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) {
    console.log('Demo admin skipped: SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD not set.');
    return null;
  }
  if (password === 'change-me-dev-only' || password.length < 8) {
    console.warn('Demo admin skipped: password is a placeholder or too short.');
    return null;
  }

  const user = await prisma.user.upsert({
    where: { email },
    update: { name: 'Platform Admin' },
    create: {
      name: 'Platform Admin',
      email,
      passwordHash: hashPassword(password),
      status: 'active',
      emailVerifiedAt: new Date(),
    },
  });

  const superRole = await prisma.role.findUnique({ where: { name: 'SUPER_ADMIN' } });
  if (superRole) {
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: user.id, roleId: superRole.id } },
      update: {},
      create: { userId: user.id, roleId: superRole.id },
    });
  }

  await prisma.profile.upsert({
    where: { userId: user.id },
    update: {},
    create: { userId: user.id, verificationStatus: 'verified' },
  });

  console.log(`Demo admin ensured: ${email}`);
  return user;
}

async function seedBaseSettings() {
  const settings = [
    { key: 'platform.currency.default', value: 'INR', type: 'string', group: 'billing', isPublic: true },
    { key: 'platform.currency.supported', value: 'INR,USD,AED,EUR,GBP', type: 'string', group: 'billing', isPublic: true },
    { key: 'bookings.allowExtensions', value: 'true', type: 'boolean', group: 'bookings', isPublic: true },
    { key: 'fleet.defaultSecurityDeposit', value: '5000', type: 'number', group: 'fleet', isPublic: true },
  ];
  for (const s of settings) {
    await prisma.setting.upsert({
      where: { key: s.key },
      update: { value: s.value },
      create: s,
    });
  }
  console.log('Base settings seeded.');
}

async function main() {
  try {
    await seedRolesAndPermissions();
    await seedBaseSettings();
    await seedDemoAdmin();
    console.log('Seed completed successfully.');
  } catch (err) {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

main();
