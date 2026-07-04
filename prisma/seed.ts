/**
 * Database seed script.
 * prisma/seed.ts
 *
 * Run: npx ts-node prisma/seed.ts
 * Or:  npm run seed
 *
 * Creates:
 *  - 1 Admin user
 *  - 1 Teacher (active)
 *  - 1 Teacher (pending — to test approve flow)
 *  - 2 Students
 *  - 15 days of ApiQuotaLog records
 */

import { PrismaClient } from '@prisma/client';
import bcryptjs from 'bcryptjs';

const prisma = new PrismaClient();

const BCRYPT_COST = 12;

async function hash(plain: string) {
  return bcryptjs.hash(plain, BCRYPT_COST);
}

async function main() {
  console.log('🌱  Seeding database...\n');

  // ─── Admin ────────────────────────────────────────────────────────────────
  const admin = await prisma.user.upsert({
    where: { email: 'admin@hsk-platform.vn' },
    update: {},
    create: {
      email: 'admin@hsk-platform.vn',
      passwordHash: await hash('Admin@123456'),
      fullName: 'System Admin',
      role: 'admin',
      status: 'active',
      preferredLanguage: 'vi',
    },
  });
  console.log(`✅  Admin: ${admin.email}`);

  // ─── Teachers ─────────────────────────────────────────────────────────────
  const teacherActive = await prisma.user.upsert({
    where: { email: 'teacher.demo@hsk-platform.vn' },
    update: {},
    create: {
      email: 'teacher.demo@hsk-platform.vn',
      passwordHash: await hash('Teacher@123456'),
      fullName: 'Nguyễn Thị Lan',
      role: 'teacher',
      status: 'active',
      hskLevel: 9,
      preferredLanguage: 'vi',
    },
  });
  console.log(`✅  Teacher (active): ${teacherActive.email}`);

  const teacherPending = await prisma.user.upsert({
    where: { email: 'teacher.pending@hsk-platform.vn' },
    update: {},
    create: {
      email: 'teacher.pending@hsk-platform.vn',
      passwordHash: await hash('Teacher@123456'),
      fullName: 'Trần Văn Minh',
      role: 'teacher',
      status: 'pending',
      hskLevel: 6,
      preferredLanguage: 'vi',
    },
  });
  console.log(`✅  Teacher (pending): ${teacherPending.email}`);

  // ─── Students ─────────────────────────────────────────────────────────────
  const student1 = await prisma.user.upsert({
    where: { email: 'student1.demo@hsk-platform.vn' },
    update: {},
    create: {
      email: 'student1.demo@hsk-platform.vn',
      passwordHash: await hash('Student@123456'),
      fullName: 'Lê Thị Hương',
      role: 'student',
      status: 'active',
      hskLevel: 2,
      preferredLanguage: 'vi',
    },
  });
  console.log(`✅  Student 1: ${student1.email}`);

  const student2 = await prisma.user.upsert({
    where: { email: 'student2.demo@hsk-platform.vn' },
    update: {},
    create: {
      email: 'student2.demo@hsk-platform.vn',
      passwordHash: await hash('Student@123456'),
      fullName: 'Phạm Đức Anh',
      role: 'student',
      status: 'active',
      hskLevel: 3,
      preferredLanguage: 'vi',
    },
  });
  console.log(`✅  Student 2: ${student2.email}`);

  // ─── API Quota Logs (15 days) ──────────────────────────────────────────────
  console.log('\n📊  Seeding API quota logs (15 days)...');

  for (let i = 14; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    date.setHours(0, 0, 0, 0);

    const total = Math.floor(Math.random() * 300) + 100; // 100–400
    const hits = Math.floor(total * (0.6 + Math.random() * 0.3)); // 60–90% hit rate
    const misses = total - hits;

    await prisma.apiQuotaLog.upsert({
      where: { logDate: date },
      update: { totalCalls: total, cacheHits: hits, cacheMisses: misses },
      create: { logDate: date, totalCalls: total, cacheHits: hits, cacheMisses: misses },
    });
  }

  console.log('✅  API quota logs seeded.\n');
  console.log('🎉  Seeding complete!\n');
  console.log('📝  Demo credentials:');
  console.log('    Admin:             admin@hsk-platform.vn        / Admin@123456');
  console.log('    Teacher (active):  teacher.demo@hsk-platform.vn / Teacher@123456');
  console.log('    Teacher (pending): teacher.pending@hsk-platform.vn / Teacher@123456');
  console.log('    Student 1:         student1.demo@hsk-platform.vn / Student@123456');
  console.log('    Student 2:         student2.demo@hsk-platform.vn / Student@123456');
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error('❌  Seed error:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
