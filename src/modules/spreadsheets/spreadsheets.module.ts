import { Module } from '@nestjs/common';
import { SpreadsheetsController } from './spreadsheets.controller';
import { SpreadsheetsService } from './spreadsheets.service';
import { KnexModule } from '~/infrastructure/database/knex/knex.module';

@Module({
  imports: [KnexModule],
  controllers: [SpreadsheetsController],
  providers: [SpreadsheetsService],
  exports: [SpreadsheetsService],
})
export class SpreadsheetsModule {}
