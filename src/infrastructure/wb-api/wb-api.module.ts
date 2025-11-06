import { Module } from '@nestjs/common';
import { WbApiService } from './wb-api.service';
import { WB_API_FETCHER } from './wb-api.fetcher';

@Module({
  providers: [
    WbApiService,
    {
      provide: WB_API_FETCHER,
      useValue: fetch,
    },
  ],
  exports: [WbApiService],
})
export class WbApiModule {}
