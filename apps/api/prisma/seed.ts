/**
 * Seeder (C9, §7.1). `npm run seed` must leave a system that can actually be
 * explored — no empty states, and demo accounts that genuinely log in.
 *
 * Idempotent: safe to run repeatedly against the same database. It upserts on
 * natural keys rather than truncating, so running it twice does not wipe data a
 * developer was in the middle of looking at.
 *
 * Scope is S1's slice: regions (reference data for the address cascade) and the
 * demo accounts. Later sprints extend this file with their own tables.
 */
// Run directly via ts-node, not through main.ts, so it needs its own env
// loading — see the identical note in src/main.ts.
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { Algorithm, hash } from '@node-rs/argon2';

const prisma = new PrismaClient();

/** Same Argon2id profile as PasswordHasherService — demo accounts are real accounts. */
const ARGON_OPTIONS = {
  algorithm: Algorithm.Argon2id,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
};

/**
 * Real coordinates, deliberately: `user_addresses.latitude/longitude` is NOT
 * NULL and feeds haversine delivery pricing later, so seeding zeroes would
 * quietly poison every distance calculation built on top (GAP-05).
 */
const REGIONS: { province: string; city: string; districts: [string, number, number][] }[] = [
  {
    province: 'DKI Jakarta',
    city: 'Jakarta Selatan',
    districts: [
      ['Kebayoran Baru', -6.2447, 106.7991],
      ['Mampang Prapatan', -6.2497, 106.8228],
      ['Setiabudi', -6.2088, 106.8317],
      ['Tebet', -6.2265, 106.8534],
      ['Pancoran', -6.2506, 106.8452],
    ],
  },
  {
    province: 'DKI Jakarta',
    city: 'Jakarta Pusat',
    districts: [
      ['Menteng', -6.1959, 106.8324],
      ['Tanah Abang', -6.2088, 106.8115],
      ['Senen', -6.1817, 106.8438],
      ['Gambir', -6.1766, 106.8232],
    ],
  },
  {
    province: 'Jawa Barat',
    city: 'Depok',
    districts: [
      ['Beji', -6.3796, 106.8206],
      ['Pancoran Mas', -6.4025, 106.8186],
      ['Cimanggis', -6.3676, 106.8666],
    ],
  },
  {
    province: 'Banten',
    city: 'Tangerang Selatan',
    districts: [
      ['Serpong', -6.3218, 106.6714],
      ['Pamulang', -6.3419, 106.7386],
      ['Ciputat', -6.3089, 106.7519],
    ],
  },
  {
    province: 'Jawa Barat',
    city: 'Bandung',
    districts: [
      ['Coblong', -6.8898, 107.6142],
      ['Sukajadi', -6.8909, 107.5931],
      ['Lengkong', -6.9296, 107.6212],
      ['Bandung Wetan', -6.9081, 107.6199],
    ],
  },
];

interface DemoAccount {
  email: string;
  password: string;
  fullName: string;
  phoneNumber: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  identityStatus: 'unverified' | 'pendingReview' | 'verified' | 'rejected';
  balanceCents: bigint;
}

/**
 * §7.1.4 demo accounts. Their states differ on purpose: the guide (C10) walks
 * through verification, so an account mid-KYC and an account still unverified
 * have to exist for those screens to have anything to show.
 */
const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    email: 'renter@rentme.demo',
    password: 'demo1234',
    fullName: 'Budi Santoso',
    phoneNumber: '+6281234567890',
    emailVerified: true,
    phoneVerified: true,
    identityStatus: 'pendingReview',
    balanceCents: 350_000n,
  },
  {
    email: 'vendor@rentme.demo',
    password: 'demo1234',
    fullName: 'Siti Rahayu',
    phoneNumber: '+6281234567891',
    emailVerified: true,
    phoneVerified: true,
    identityStatus: 'verified',
    balanceCents: 1_250_000n,
  },
  {
    email: 'baru@rentme.demo',
    password: 'demo1234',
    fullName: 'Andi Pratama',
    phoneNumber: '+6281234567892',
    emailVerified: false,
    phoneVerified: false,
    identityStatus: 'unverified',
    balanceCents: 0n,
  },
];

async function seedRegions(): Promise<Map<string, bigint>> {
  const districtIds = new Map<string, bigint>();

  for (const region of REGIONS) {
    const existingCity = await prisma.city.findFirst({
      where: { name: region.city, provinceName: region.province },
      select: { id: true },
    });
    const city =
      existingCity ??
      (await prisma.city.create({
        data: { name: region.city, provinceName: region.province },
        select: { id: true },
      }));

    for (const [name, latitude, longitude] of region.districts) {
      const existing = await prisma.district.findFirst({
        where: { cityId: city.id, name },
        select: { id: true },
      });
      const district =
        existing ??
        (await prisma.district.create({
          data: { cityId: city.id, name, latitude, longitude },
          select: { id: true },
        }));
      districtIds.set(`${region.city}/${name}`, district.id);
    }
  }

  return districtIds;
}

async function seedAccounts(districtIds: Map<string, bigint>): Promise<void> {
  const now = new Date();

  for (const account of DEMO_ACCOUNTS) {
    const passwordHash = await hash(account.password, ARGON_OPTIONS);
    const user = await prisma.user.upsert({
      where: { email: account.email },
      create: {
        email: account.email,
        passwordHash,
        fullName: account.fullName,
        phoneNumber: account.phoneNumber,
        emailVerifiedAt: account.emailVerified ? now : null,
        phoneVerifiedAt: account.phoneVerified ? now : null,
        identityStatus: account.identityStatus,
        balanceCents: account.balanceCents,
      },
      // Re-running the seeder resets the demo password, so a demo account that
      // somebody changed during a walkthrough returns to the documented one.
      update: {
        passwordHash,
        fullName: account.fullName,
        identityStatus: account.identityStatus,
        balanceCents: account.balanceCents,
      },
      select: { id: true },
    });

    const hasAddress = await prisma.userAddress.findFirst({
      where: { userId: user.id },
      select: { id: true },
    });
    if (!hasAddress) {
      const districtId = districtIds.get('Jakarta Selatan/Mampang Prapatan');
      if (districtId === undefined) throw new Error('Seed districts are missing.');
      const district = await prisma.district.findUniqueOrThrow({
        where: { id: districtId },
        select: { latitude: true, longitude: true },
      });
      await prisma.userAddress.create({
        data: {
          userId: user.id,
          label: 'Rumah',
          recipientName: account.fullName,
          recipientPhone: account.phoneNumber,
          addressLine: 'Jl. Kemang Raya No. 45, RT 03/RW 05',
          districtId,
          postalCode: '12730',
          latitude: district.latitude,
          longitude: district.longitude,
          isPrimary: true,
        },
      });
    }

    const hasBank = await prisma.userBankInfo.findFirst({
      where: { userId: user.id },
      select: { id: true },
    });
    if (!hasBank && account.identityStatus === 'verified') {
      await prisma.userBankInfo.create({
        data: {
          userId: user.id,
          bankName: 'BCA',
          accountNumber: '1234567890',
          accountHolderName: account.fullName,
          isPrimary: true,
        },
      });
    }
  }
}

async function main(): Promise<void> {
  const districtIds = await seedRegions();
  await seedAccounts(districtIds);

  const [cities, districts, users] = await Promise.all([
    prisma.city.count(),
    prisma.district.count(),
    prisma.user.count(),
  ]);

  console.log(`Seed selesai: ${cities} kota, ${districts} kecamatan, ${users} akun.`);
  console.log('Akun demo (kata sandi: demo1234):');
  for (const account of DEMO_ACCOUNTS) {
    console.log(`  - ${account.email} — ${account.fullName} (${account.identityStatus})`);
  }
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => {
    void prisma.$disconnect();
  });
