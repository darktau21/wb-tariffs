import {
  ClassSerializerInterceptor,
  Module,
  ValidationPipe,
} from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';
import { AppConfigModule } from './config/config.module';
import { AppConfigService } from './config/config.service';
import { APP_INTERCEPTOR, APP_PIPE, Reflector } from '@nestjs/core';
import { HealthModule } from './modules/health/health.module';
import { WbApiModule } from './infrastructure/wb-api/wb-api.module';
import { CollectorModule } from './modules/collector/collector.module';
import { TariffsModule } from './modules/tariffs/tariffs.module';
import { SpreadsheetsModule } from './modules/spreadsheets/spreadsheets.module';
import { RedisModule } from './infrastructure/database/redis/redis.module';
import { KnexModule } from './infrastructure/database/knex/knex.module';
import { BullModule } from '@nestjs/bullmq';
import { BullBoardModule } from '@bull-board/nestjs';
import { ExpressAdapter } from '@bull-board/express';
import { BULL_BOARD_ROUTE } from './common/const';

@Module({
  imports: [
    AppConfigModule,
    LoggerModule.forRootAsync({
      inject: [AppConfigService],
      useFactory: (configService: AppConfigService) => ({
        pinoHttp: {
          useLevel: configService.get('LOG_LEVEL'),
        },
      }),
    }),
    HealthModule,
    WbApiModule,
    CollectorModule,
    TariffsModule,
    SpreadsheetsModule,
    RedisModule,
    KnexModule,
    BullModule.forRootAsync({
      inject: [AppConfigService],
      useFactory: (configService: AppConfigService) => ({
        connection: {
          connectTimeout: 10_000,
          db: 1,
          enableReadyCheck: true,
          host: configService.get('REDIS_HOST'),
          lazyConnect: true,
          maxRetriesPerRequest: 3,
          password: configService.get('REDIS_PASSWORD'),
          port: configService.get('REDIS_PORT'),
          username: configService.get('REDIS_USER'),
        },
      }),
    }),
    BullBoardModule.forRoot({
      adapter: ExpressAdapter,
      route: `/${BULL_BOARD_ROUTE}`,
    }),
  ],
  providers: [
    {
      inject: [Reflector],
      provide: APP_INTERCEPTOR,
      useFactory: (reflector: Reflector) =>
        new ClassSerializerInterceptor(reflector, {
          strategy: 'excludeAll',
        }),
    },
    {
      provide: APP_PIPE,
      useFactory: () =>
        new ValidationPipe({
          transform: true,
          whitelist: true,
        }),
    },
  ],
})
export class AppModule {}
