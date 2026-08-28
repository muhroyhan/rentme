import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/auth/public.decorator';
import { DomainException } from '../../common/filters/domain-exception';

/**
 * Proves the error envelope (§2.4.12) end-to-end through a real Nest+Fastify
 * app, not just a unit test of the filter in isolation. No business meaning.
 */
@ApiTags('examples')
@Controller('examples')
export class ExamplesController {
  // Both routes are demonstrations of the error contract, carrying no user
  // data — public so they stay reachable exactly as S0 proved them.
  @Public()
  @Get('ping')
  @ApiOperation({ summary: 'Trivial liveness check for the examples module' })
  ping(): { ok: true } {
    return { ok: true };
  }

  @Public()
  @Get('error-demo')
  @ApiOperation({
    summary: 'Deliberately throws, demonstrating the §2.4.12 error envelope',
  })
  errorDemo(): never {
    throw new DomainException(
      'AVAILABILITY_CONFLICT',
      'Demo: the requested item is not available for the selected period.',
      409,
      { itemId: 'demo-item', requestedPeriod: '2026-09-01/2026-09-05' },
    );
  }
}
