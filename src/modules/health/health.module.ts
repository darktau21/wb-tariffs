import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { HealthCheckController } from './health.controller';
import { AppHealthCheckService } from './health.service';

@Module({
  imports: [TerminusModule],
  controllers: [HealthCheckController],
  providers: [AppHealthCheckService],
})
export class HealthModule {}
