import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { StrategyRegistry } from '../core/strategy-registry.service';
import { ProcessJobData, PROCESSOR_QUEUE_NAME } from '../core/pipeline.types';

@Processor(PROCESSOR_QUEUE_NAME, {
  concurrency: 5,
})
export class ProcessWorker extends WorkerHost {
  private readonly logger = new Logger(ProcessWorker.name);

  constructor(private readonly strategyRegistry: StrategyRegistry) {
    super();
  }

  async process(job: Job<ProcessJobData>): Promise<unknown> {
    const { pipelineId, strategyName, collectedData } = job.data;
    const startTime = new Date();

    await job.log(
      `[${startTime.toISOString()}] PROCESS STARTED - Pipeline: ${pipelineId}, Strategy: ${strategyName}`,
    );
    await job.updateProgress(0);

    try {
      await job.log(`Executing process strategy: ${strategyName}`);
      const strategy = this.strategyRegistry.getProcessStrategy(strategyName);
      await job.updateProgress(40);

      const processed = await strategy.process(collectedData);
      await job.log(`Data processed successfully`);
      await job.updateProgress(100);

      const endTime = new Date();
      const duration = endTime.getTime() - startTime.getTime();
      await job.log(
        `[${endTime.toISOString()}] PROCESS COMPLETED - Pipeline: ${pipelineId}, Duration: ${duration}ms`,
      );

      return processed;
    } catch (error) {
      const errorMessage = `Process job failed for pipeline ${pipelineId}: ${error instanceof Error ? error.message : String(error)}`;
      await job.log(errorMessage);
      this.logger.error(
        errorMessage,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    }
  }
}
