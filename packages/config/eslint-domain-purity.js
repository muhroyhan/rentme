// C5 / §2.1.3 rule 2: domain/ must not import anything from NestJS, Prisma,
// Fastify, or BullMQ — this is what makes business rules testable without a
// database or HTTP, and makes coverage in domain/ meaningful rather than
// cosmetic. Enforced here (not just by convention) so a violation fails CI.
const FORBIDDEN = [
  { group: ['@nestjs/*', '@nestjs'], message: 'domain/ must not import NestJS — see docs/development/02-system-design.md §2.1.3.' },
  { group: ['@prisma/client', '.prisma/*'], message: 'domain/ must not import Prisma — pass plain data in from the application service.' },
  { group: ['fastify', '@fastify/*'], message: 'domain/ must not import Fastify.' },
  { group: ['bullmq', '@nestjs/bullmq'], message: 'domain/ must not import BullMQ.' },
];

module.exports = [
  {
    files: ['**/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: FORBIDDEN }],
    },
  },
];
