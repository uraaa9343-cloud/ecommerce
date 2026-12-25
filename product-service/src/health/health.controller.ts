import { Controller, Get } from '@nestjs/common';
import { UserClientService } from '../user-client/user-client.service';

@Controller('health')
export class HealthController {
  constructor(private readonly userClient: UserClientService) {}

  @Get()
  async check() {
    const up = await this.userClient.isHealthy();
    return { status: up ? 'ok' : 'degraded', userService: up ? 'up' : 'down' };
  }
}