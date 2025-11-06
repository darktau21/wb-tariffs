import { Global, Module } from '@nestjs/common';
import { KnexService } from './knex.service';
import { AppConfigModule } from '~/config/config.module';

@Global()
@Module({
  imports: [AppConfigModule],
  providers: [KnexService],
  exports: [KnexService],
})
export class KnexModule {}
