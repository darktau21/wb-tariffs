import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { StrategyRegistry } from '../core/strategy-registry.service';
import { SaveJobData, SAVER_QUEUE_NAME } from '../core/pipeline.types';

@Processor(SAVER_QUEUE_NAME, {
  concurrency: 10,
})
export class SaveWorker extends WorkerHost {
  private readonly logger = new Logger(SaveWorker.name);

  constructor(private readonly strategyRegistry: StrategyRegistry) {
    super();
  }

  async process(job: Job<SaveJobData>): Promise<void> {
    const { pipelineId, strategyName, processedData } = job.data;
    const startTime = new Date();

    await job.log(
      `[${startTime.toISOString()}] SAVE STARTED - Pipeline: ${pipelineId}, Strategy: ${strategyName}`,
    );
    await job.updateProgress(0);

    try {
      await job.log(`Executing save strategy: ${strategyName}`);
      const strategy = this.strategyRegistry.getSaveStrategy(strategyName);
      await job.updateProgress(40);

      await strategy.save(processedData);
      await job.log(`Data saved successfully with strategy ${strategyName}`);
      await job.updateProgress(100);

      const endTime = new Date();
      const duration = endTime.getTime() - startTime.getTime();
      await job.log(
        `[${endTime.toISOString()}] SAVE COMPLETED - Pipeline: ${pipelineId}, Strategy: ${strategyName}, Duration: ${duration}ms`,
      );
    } catch (error) {
      const errorMessage = `Save job failed for pipeline ${pipelineId} with strategy ${strategyName}: ${error instanceof Error ? error.message : String(error)}`;
      await job.log(errorMessage);
      this.logger.error(
        errorMessage,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    }
  }
}
