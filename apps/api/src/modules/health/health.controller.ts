import { Controller, Get } from '@nestjs/common';
import { Public } from '../../common/auth/public.decorator';

@Controller('health')
export class HealthController {
  // Public: the keepalive workflow (§5.3.1) hits this every 10 minutes with no
  // credentials, and an uptime probe that needs a token is not an uptime probe.
  @Public()
  @Get()
  check(): { status: string } {
    return { status: 'ok' };
  }
}
