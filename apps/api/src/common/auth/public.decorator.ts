import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'rentme:isPublic';

/**
 * Marks a route as reachable without authentication.
 *
 * The default is the opposite: `JwtAuthGuard` is bound globally, so a route
 * with no decorator at all is *protected*, not open. That direction is
 * deliberate — forgetting a decorator then produces a 401 someone notices,
 * rather than an unguarded endpoint nobody does.
 *
 * TC-SEC-14 (test/authorization-coverage.int-spec.ts) walks every registered
 * handler and fails if a route is neither `@Public()` nor guarded, so adding a
 * route without making this choice cannot pass CI.
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
