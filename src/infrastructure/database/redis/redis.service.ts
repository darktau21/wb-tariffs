import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import Redis from 'ioredis';

import { AppConfigService } from '~/config/config.service';

@Injectable()
export class RedisService
  extends Redis
  implements OnModuleDestroy, OnModuleInit
{
  private readonly logger = new Logger(RedisService.name);
  constructor(private readonly configService: AppConfigService) {
    super({
      connectTimeout: 10_000,
      db: 0,
      enableReadyCheck: true,
      host: configService.get('REDIS_HOST'),
      lazyConnect: true,
      maxRetriesPerRequest: 3,
      password: configService.get('REDIS_PASSWORD'),
      port: configService.get('REDIS_PORT'),
      username: configService.get('REDIS_USER'),
    });
  }
  onModuleInit() {
    this.on('error', (error) => {
      this.logger.error('Redis error', error);
    });
    this.on('connect', () => {
      this.logger.log('Redis connected');
    });
    this.on('ready', () => {
      this.logger.log('Redis ready');
    });
  }
  onModuleDestroy() {
    this.disconnect();
    this.logger.log('Redis disconnected');
  }
}
