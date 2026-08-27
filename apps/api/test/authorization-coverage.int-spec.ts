import { Test } from '@nestjs/testing';
import { DiscoveryModule, DiscoveryService, MetadataScanner, Reflector } from '@nestjs/core';
import { PATH_METADATA } from '@nestjs/common/constants';
import { Module } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { IS_PUBLIC_KEY } from '../src/common/auth/public.decorator';

/**
 * TC-SEC-14 — "a new route without an authorization decorator fails an
 * architecture test".
 *
 * This walks **every controller handler actually registered in AppModule**, so
 * it covers routes nobody thought to write a test for — which is the entire
 * point. `JwtAuthGuard` is bound globally, so a route is safe if it either
 * inherits that guard (no decorator needed) or is *deliberately* marked
 * `@Public()`. What this test forbids is the third case: a route on the public
 * allowlist that nobody put there on purpose.
 *
 * The allowlist below is the record of that deliberation. Adding a `@Public()`
 * route without adding it here fails the build, which forces the decision to be
 * argued in a diff rather than made silently.
 */
const DELIBERATELY_PUBLIC = new Set([
  // Uptime probe — the keepalive workflow calls it with no credentials (§5.3.1).
  'GET /health',
  // Error-contract demonstrations from S0; carry no user data.
  'GET /examples/ping',
  'GET /examples/error-demo',
  // §2.4.1 — every auth route exists precisely because the caller has no
  // session yet. Each carries an explicit rate limit instead (TC-SEC-10).
  'POST /auth/register',
  'POST /auth/login',
  'POST /auth/refresh',
  'POST /auth/logout',
  'POST /auth/otp/request',
  'POST /auth/otp/verify',
  'POST /auth/email/verify',
  'POST /auth/email/resend',
  'POST /auth/password/forgot',
  'POST /auth/password/reset',
  // §2.4.2 — published administrative reference data. A guest fills in an
  // address before having an account (REQ-CART-05).
  'GET /regions/cities',
  'GET /regions/districts',
]);

@Module({ imports: [AppModule, DiscoveryModule] })
class ScannerModule {}

interface RouteInfo {
  signature: string;
  isPublic: boolean;
}

function collectRoutes(
  discovery: DiscoveryService,
  scanner: MetadataScanner,
  reflector: Reflector,
): RouteInfo[] {
  const routes: RouteInfo[] = [];

  for (const wrapper of discovery.getControllers()) {
    const { instance, metatype } = wrapper;
    if (!instance || !metatype) continue;

    const controllerPath = Reflect.getMetadata(PATH_METADATA, metatype) ?? '';
    const prototype = Object.getPrototypeOf(instance) as object;

    scanner.getAllMethodNames(prototype).forEach((methodName) => {
      const handler = (instance as Record<string, unknown>)[methodName];
      if (typeof handler !== 'function') return;

      const methodPath = Reflect.getMetadata(PATH_METADATA, handler);
      if (methodPath === undefined) return; // not a route handler

      const verb = httpVerbOf(handler);
      const fullPath = joinPaths(String(controllerPath), String(methodPath));
      const isPublic =
        reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [handler as never, metatype]) === true;

      routes.push({ signature: `${verb} ${fullPath}`, isPublic });
    });
  }

  return routes;
}

const METHOD_METADATA = 'method';
const VERBS = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'ALL', 'OPTIONS', 'HEAD', 'SEARCH'];

function httpVerbOf(handler: unknown): string {
  const index = Reflect.getMetadata(METHOD_METADATA, handler as never);
  return typeof index === 'number' ? (VERBS[index] ?? 'UNKNOWN') : 'UNKNOWN';
}

function joinPaths(controllerPath: string, methodPath: string): string {
  const parts = [controllerPath, methodPath]
    .map((p) => p.replace(/^\/+|\/+$/g, ''))
    .filter((p) => p.length > 0 && p !== '/');
  return `/${parts.join('/')}`;
}

describe('TC-SEC-14 — every route makes an explicit authorization decision', () => {
  let routes: RouteInfo[];
  let close: () => Promise<void>;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET ??= 'architecture-test-secret';
    // No database or Redis connection is opened: the module is only
    // *initialized* far enough to enumerate its controllers.
    const moduleRef = await Test.createTestingModule({ imports: [ScannerModule] }).compile();
    routes = collectRoutes(
      moduleRef.get(DiscoveryService),
      moduleRef.get(MetadataScanner),
      moduleRef.get(Reflector),
    );
    close = () => moduleRef.close();
  }, 120_000);

  afterAll(async () => {
    await close?.();
  });

  it('discovers the registered routes at all (guards against a vacuous pass)', () => {
    // Without this, deleting the scanner logic would make every assertion below
    // pass over an empty array.
    expect(routes.length).toBeGreaterThanOrEqual(12);
  });

  it('no route is public unless it is on the reviewed allowlist', () => {
    const unexpected = routes
      .filter((route) => route.isPublic && !DELIBERATELY_PUBLIC.has(route.signature))
      .map((route) => route.signature);

    expect(unexpected).toEqual([]);
  });

  it('every allowlisted route still exists — the list cannot rot silently', () => {
    const live = new Set(routes.map((route) => route.signature));
    const stale = [...DELIBERATELY_PUBLIC].filter((signature) => !live.has(signature));

    expect(stale).toEqual([]);
  });

  it('every account route is protected, not merely assumed to be', () => {
    const accountRoutes = routes.filter((route) => /\s\/me(\/|$)/.test(route.signature));
    expect(accountRoutes.length).toBeGreaterThanOrEqual(7);
    expect(accountRoutes.filter((route) => route.isPublic)).toEqual([]);
  });
});
