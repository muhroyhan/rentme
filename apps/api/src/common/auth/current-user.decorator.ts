import { ExecutionContext, InternalServerErrorException, createParamDecorator } from '@nestjs/common';
import type { AuthenticatedPrincipal, RequestWithPrincipal } from './jwt-auth.guard';

/**
 * Injects the principal resolved by `JwtAuthGuard`.
 *
 * Throws rather than returning `undefined` when no principal is present: that
 * combination means a protected handler ran without the guard, and a handler
 * that silently receives "no user" would go on to query with an undefined id.
 * Failing loudly turns a misconfiguration into a visible 500 in tests instead
 * of a data leak in production.
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedPrincipal => {
    const request = ctx.switchToHttp().getRequest<RequestWithPrincipal>();
    if (!request.principal) {
      throw new InternalServerErrorException(
        'Handler requires an authenticated principal but none was resolved.',
      );
    }
    return request.principal;
  },
);
