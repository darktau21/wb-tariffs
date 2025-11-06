import { Processor, WorkerHost, InjectQueue } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job, Queue } from 'bullmq';
import {
  PipelineExecutorJobData,
  CollectJobData,
  ProcessJobData,
  SaveJobData,
  JobType,
  PIPELINE_EXECUTOR_QUEUE_NAME,
  COLLECTOR_QUEUE_NAME,
  PROCESSOR_QUEUE_NAME,
  SAVER_QUEUE_NAME,
} from '../core/pipeline.types';

@Processor(PIPELINE_EXECUTOR_QUEUE_NAME, {
  concurrency: 1,
})
export class PipelineExecutorWorker extends WorkerHost {
  private readonly logger = new Logger(PipelineExecutorWorker.name);
  private readonly JOB_TIMEOUT = 3_600_000;
  private readonly POLL_INTERVAL = 1000;

  private async waitForJobCompletion<T = unknown>(
    job: { id?: string },
    queue: Queue,
  ): Promise<T> {
    if (!job.id) {
      throw new Error('Job ID is missing');
    }

    const startTime = Date.now();
    while (Date.now() - startTime < this.JOB_TIMEOUT) {
      const jobState = await queue.getJob(job.id);
      if (!jobState) {
        throw new Error(`Job ${job.id} not found`);
      }

      const state = await jobState.getState();
      if (state === 'completed') {
        const returnValue: unknown = jobState.returnvalue;
        return returnValue as T;
      }
      if (state === 'failed') {
        const failedReason = jobState.failedReason;
        throw new Error(
          `Job ${job.id} failed: ${failedReason || 'Unknown error'}`,
        );
      }

      await new Promise((resolve) => setTimeout(resolve, this.POLL_INTERVAL));
    }

    throw new Error(`Job ${job.id} timeout after ${this.JOB_TIMEOUT}ms`);
  }

  constructor(
    @InjectQueue(COLLECTOR_QUEUE_NAME)
    private readonly collectorQueue: Queue,
    @InjectQueue(PROCESSOR_QUEUE_NAME)
    private readonly processorQueue: Queue,
    @InjectQueue(SAVER_QUEUE_NAME)
    private readonly saverQueue: Queue,
  ) {
    super();
  }

  async process(job: Job<PipelineExecutorJobData>): Promise<void> {
    const { pipelineId, config, input } = job.data;
    const startTime = new Date();

    await job.log(
      `[${startTime.toISOString()}] PIPELINE EXECUTOR STARTED - Pipeline: ${pipelineId}, Config: ${config.name}`,
    );
    await job.updateProgress(0);

    try {
      await job.log(`Step 1/3: Starting collect job`);
      await job.updateProgress(10);

      const collectJob = await this.collectorQueue.add(
        JobType.COLLECT,
        {
          pipelineId,
          strategyName: config.collectStrategy,
          input,
        } as CollectJobData,
        {
          attempts: config.retryPolicy?.attempts || 3,
          backoff: {
            type: 'exponential',
            delay: config.retryPolicy?.backoff || 5000,
          },
          jobId: `collect-${pipelineId}`,
        },
      );

      await job.log(`Collect job added, waiting for completion...`);
      const collectedData = await this.waitForJobCompletion(
        collectJob,
        this.collectorQueue,
      );
      await job.log(`Collect job completed`);
      await job.updateProgress(40);

      await job.log(`Step 2/3: Starting process job`);
      await job.updateProgress(50);

      const processJob = await this.processorQueue.add(
        JobType.PROCESS,
        {
          pipelineId,
          strategyName: config.processStrategy,
          collectedData,
        } as ProcessJobData,
        {
          attempts: config.retryPolicy?.attempts || 3,
          backoff: {
            type: 'exponential',
            delay: config.retryPolicy?.backoff || 5000,
          },
          jobId: `process-${pipelineId}`,
        },
      );

      await job.log(`Process job added, waiting for completion...`);
      const processedData = await this.waitForJobCompletion(
        processJob,
        this.processorQueue,
      );
      await job.log(`Process job completed`);
      await job.updateProgress(80);

      await job.log(
        `Step 3/3: Starting ${config.saveStrategies.length} save job(s)`,
      );
      await job.updateProgress(85);

      const saveJobs = await Promise.all(
        config.saveStrategies.map((strategyName, index) =>
          this.saverQueue.add(
            JobType.SAVE,
            {
              pipelineId,
              strategyName,
              processedData,
            } as SaveJobData,
            {
              attempts: config.retryPolicy?.attempts || 3,
              backoff: {
                type: 'exponential',
                delay: config.retryPolicy?.backoff || 5000,
              },
              jobId: `save-${pipelineId}-${index}`,
            },
          ),
        ),
      );

      await job.log(
        `${saveJobs.length} save job(s) added, waiting for completion...`,
      );

      if (config.parallelSave) {
        await Promise.all(
          saveJobs.map((saveJob) =>
            this.waitForJobCompletion(saveJob, this.saverQueue),
          ),
        );
        await job.log(
          `All ${saveJobs.length} save job(s) completed in parallel`,
        );
      } else {
        for (let i = 0; i < saveJobs.length; i++) {
          await this.waitForJobCompletion(saveJobs[i], this.saverQueue);
          await job.log(`Save job ${i + 1}/${saveJobs.length} completed`);
        }
      }

      await job.updateProgress(100);

      const endTime = new Date();
      const duration = endTime.getTime() - startTime.getTime();
      await job.log(
        `[${endTime.toISOString()}] PIPELINE EXECUTOR COMPLETED - Pipeline: ${pipelineId}, Duration: ${duration}ms`,
      );
    } catch (error) {
      const errorMessage = `Pipeline executor failed for pipeline ${pipelineId}: ${error instanceof Error ? error.message : String(error)}`;
      await job.log(errorMessage);
      this.logger.error(
        errorMessage,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    }
  }
}
