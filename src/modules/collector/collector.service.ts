import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PIPELINES } from './configs/pipelines.config';
import { PipelineOrchestrator } from './core/pipeline-orchestrator.service';
import { PipelineRepeatOptions } from './core/pipeline.types';
import { StrategyRegistry } from './core/strategy-registry.service';
import { DatabaseSaveStrategy } from './strategies/wbBoxTariffs/database-save.strategy';
import { NormalizeTariffsProcessStrategy } from './strategies/wbBoxTariffs/normalize-tariffs-process.strategy';
import { WbBoxTariffsCollectStrategy } from './strategies/wbBoxTariffs/wb-box-tariffs-collect.strategy';
import { SpreadsheetSaveStrategy } from './strategies/wbBoxTariffs/spreadsheet-save.strategy';

@Injectable()
export class CollectorService implements OnModuleInit {
  private readonly logger = new Logger(CollectorService.name);

  constructor(
    private readonly orchestrator: PipelineOrchestrator,
    private readonly registry: StrategyRegistry,
    private readonly wbBoxTariffsCollect: WbBoxTariffsCollectStrategy,
    private readonly normalizeTariffsProcess: NormalizeTariffsProcessStrategy,
    private readonly databaseSave: DatabaseSaveStrategy,
    private readonly spreadsheetSave: SpreadsheetSaveStrategy,
  ) {}

  async onModuleInit(): Promise<void> {
    this.logger.log('Initializing collector service');

    this.registry.registerCollectStrategy(this.wbBoxTariffsCollect);
    this.registry.registerProcessStrategy(this.normalizeTariffsProcess);
    this.registry.registerSaveStrategy(this.databaseSave);
    this.registry.registerSaveStrategy(this.spreadsheetSave);

    this.logger.log(
      `Registered ${this.registry.listCollectStrategies().length} collect strategies`,
    );
    this.logger.log(
      `Registered ${this.registry.listProcessStrategies().length} process strategies`,
    );
    this.logger.log(
      `Registered ${this.registry.listSaveStrategies().length} save strategies`,
    );

    await this.startPipeline('WB_BOX_TARIFFS', undefined, {
      pattern: '0 * * * *',
    });
  }

  async startPipeline<TInput = unknown>(
    pipelineName: string,
    input: TInput,
    repeatOptions?: PipelineRepeatOptions,
  ): Promise<string> {
    const config = PIPELINES[pipelineName];

    if (!config) {
      throw new Error(`Pipeline "${pipelineName}" not found`);
    }

    return this.orchestrator.startPipeline(config, input, repeatOptions);
  }

  listPipelines(): string[] {
    return Object.keys(PIPELINES);
  }
}
