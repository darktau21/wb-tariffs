import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { WbApiModule } from '~/infrastructure/wb-api/wb-api.module';
import { CollectorService } from './collector.service';
import { PipelineOrchestrator } from './core/pipeline-orchestrator.service';
import { StrategyRegistry } from './core/strategy-registry.service';
import { WbBoxTariffsCollectStrategy } from './strategies/wbBoxTariffs/wb-box-tariffs-collect.strategy';
import { NormalizeTariffsProcessStrategy } from './strategies/wbBoxTariffs/normalize-tariffs-process.strategy';
import { DatabaseSaveStrategy } from './strategies/wbBoxTariffs/database-save.strategy';
import { SpreadsheetSaveStrategy } from './strategies/wbBoxTariffs/spreadsheet-save.strategy';
import { GoogleSpreadsheetModule } from '~/infrastructure/google-spreadsheet/google-spreadsheet.module';
import { SpreadsheetsModule } from '~/modules/spreadsheets/spreadsheets.module';
import { CollectWorker } from './workers/collect.worker';
import { ProcessWorker } from './workers/process.worker';
import { SaveWorker } from './workers/save.worker';
import { PipelineExecutorWorker } from './workers/pipeline-executor.worker';
import { BullBoardModule } from '@bull-board/nestjs';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import {
  COLLECTOR_QUEUE_NAME,
  PIPELINE_EXECUTOR_QUEUE_NAME,
  PROCESSOR_QUEUE_NAME,
  SAVER_QUEUE_NAME,
} from './core/pipeline.types';
import { CollectorController } from './collector.controller';

@Module({
  imports: [
    WbApiModule,
    GoogleSpreadsheetModule,
    SpreadsheetsModule,
    BullModule.registerQueue(
      { name: PIPELINE_EXECUTOR_QUEUE_NAME },
      { name: COLLECTOR_QUEUE_NAME },
      { name: PROCESSOR_QUEUE_NAME },
      { name: SAVER_QUEUE_NAME },
    ),
    BullBoardModule.forFeature({
      name: PIPELINE_EXECUTOR_QUEUE_NAME,
      adapter: BullMQAdapter,
    }),
    BullBoardModule.forFeature({
      name: COLLECTOR_QUEUE_NAME,
      adapter: BullMQAdapter,
    }),
    BullBoardModule.forFeature({
      name: PROCESSOR_QUEUE_NAME,
      adapter: BullMQAdapter,
    }),
    BullBoardModule.forFeature({
      name: SAVER_QUEUE_NAME,
      adapter: BullMQAdapter,
    }),
  ],
  controllers: [CollectorController],
  providers: [
    // Core services
    CollectorService,
    PipelineOrchestrator,
    StrategyRegistry,

    // Workers
    PipelineExecutorWorker,
    CollectWorker,
    ProcessWorker,
    SaveWorker,

    // Strategies - Collect
    WbBoxTariffsCollectStrategy,

    // Strategies - Process
    NormalizeTariffsProcessStrategy,

    // Strategies - Save
    DatabaseSaveStrategy,
    SpreadsheetSaveStrategy,
  ],
  exports: [CollectorService],
})
export class CollectorModule {}
