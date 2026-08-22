import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { DomainException } from '../../common/filters/domain-exception';

/**
 * Proves the error envelope (§2.4.12) end-to-end through a real Nest+Fastify
 * app, not just a unit test of the filter in isolation. No business meaning.
 */
@ApiTags('examples')
@Controller('examples')
export class ExamplesController {
  @Get('ping')
  @ApiOperation({ summary: 'Trivial liveness check for the examples module' })
  ping(): { ok: true } {
    return { ok: true };
  }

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
