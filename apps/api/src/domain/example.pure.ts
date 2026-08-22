// Placeholder proving src/domain/ is real TypeScript that eslint actually
// lints (not just an empty directory) — real domain modules land in S1+.
// Must stay free of NestJS/Prisma/Fastify/BullMQ imports; enforced by
// packages/config/eslint-domain-purity.js.
export function isNonEmpty(value: string): boolean {
  return value.trim().length > 0;
}
