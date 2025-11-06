import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { StrategyRegistry } from '../core/strategy-registry.service';
import { CollectJobData, COLLECTOR_QUEUE_NAME } from '../core/pipeline.types';

@Processor(COLLECTOR_QUEUE_NAME, {
  concurrency: 5,
})
export class CollectWorker extends WorkerHost {
  private readonly logger = new Logger(CollectWorker.name);

  constructor(private readonly strategyRegistry: StrategyRegistry) {
    super();
  }

  async process(job: Job<CollectJobData>): Promise<unknown> {
    const { pipelineId, strategyName, input } = job.data;
    const startTime = new Date();

    await job.log(
      `[${startTime.toISOString()}] COLLECT STARTED - Pipeline: ${pipelineId}, Strategy: ${strategyName}`,
    );
    await job.updateProgress(0);

    try {
      const strategy = this.strategyRegistry.getCollectStrategy(strategyName);
      await job.log(`Executing collect strategy: ${strategyName}`);
      await job.updateProgress(30);
      await job.log(`Collecting data with input: ${JSON.stringify(input)}`);
      const collected = await strategy.collect(input);
      await job.log(`Data collected successfully`);
      await job.updateProgress(100);

      const endTime = new Date();
      const duration = endTime.getTime() - startTime.getTime();
      await job.log(
        `[${endTime.toISOString()}] COLLECT COMPLETED - Pipeline: ${pipelineId}, Duration: ${duration}ms`,
      );

      return collected;
    } catch (error) {
      const errorMessage = `Collect job failed for pipeline ${pipelineId}: ${error instanceof Error ? error.message : String(error)}`;
      await job.log(errorMessage);
      this.logger.error(
        errorMessage,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    }
  }
}
