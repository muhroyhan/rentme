import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { FastifyRequest } from 'fastify';
import { IS_PUBLIC_KEY } from './public.decorator';

export interface AuthenticatedPrincipal {
  userId: bigint;
  email: string;
}

/** Fastify request carrying the principal this guard resolved. */
export type RequestWithPrincipal = FastifyRequest & { principal?: AuthenticatedPrincipal };

export interface AccessTokenPayload {
  sub: string;
  email: string;
}

/**
 * Bound globally in AppModule via APP_GUARD, so authentication is the default
 * and `@Public()` is the exception (REQ-AUTH-08).
 *
 * This guard only answers "who is calling". It deliberately does not answer
 * "may they touch this row" — that is decided at the point that reads or
 * writes the data, because a guard cannot see which record an id refers to,
 * and inferring ownership from the wrapper is precisely what §9.1 forbids.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<RequestWithPrincipal>();
    const token = this.extractBearerToken(request);
    if (!token) {
      throw new UnauthorizedException('Sesi berakhir. Silakan masuk kembali.');
    }

    try {
      const payload = await this.jwtService.verifyAsync<AccessTokenPayload>(token);
      request.principal = { userId: BigInt(payload.sub), email: payload.email };
      return true;
    } catch {
      // Expired, tampered, or signed with another secret — all the same to the
      // caller (§2.4.12: "Sesi berakhir" stays 401).
      throw new UnauthorizedException('Sesi berakhir. Silakan masuk kembali.');
    }
  }

  private extractBearerToken(request: FastifyRequest): string | null {
    const header = request.headers.authorization;
    if (!header) return null;
    const [scheme, value] = header.split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !value) return null;
    return value;
  }
}
