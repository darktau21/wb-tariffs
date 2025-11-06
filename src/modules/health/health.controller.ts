import { Controller, Get } from '@nestjs/common';
import { HealthCheck } from '@nestjs/terminus';

import { AppHealthCheckService } from './health.service';
import { ExposeAllDto } from '~/common/dto/expose-all.dto';

@Controller('/health')
export class HealthCheckController {
  constructor(private readonly healthCheckService: AppHealthCheckService) {}

  @Get()
  @HealthCheck()
  async check() {
    const result = await this.healthCheckService.check();
    return new ExposeAllDto(result);
  }
}
