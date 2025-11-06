import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { randomUUID } from 'crypto';
import {
  PipelineConfig,
  PipelineRepeatOptions,
  PIPELINE_EXECUTOR_QUEUE_NAME,
  PipelineExecutorJobData,
  JobType,
} from './pipeline.types';

@Injectable()
export class PipelineOrchestrator {
  private readonly logger = new Logger(PipelineOrchestrator.name);

  constructor(
    @InjectQueue(PIPELINE_EXECUTOR_QUEUE_NAME)
    private readonly pipelineQueue: Queue,
  ) {}

  async startPipeline<TInput = unknown>(
    config: PipelineConfig,
    input: TInput,
    repeatOptions?: PipelineRepeatOptions,
  ): Promise<string> {
    const pipelineId = randomUUID();

    this.logger.log(`Starting pipeline "${config.name}" with ID ${pipelineId}`);

    const jobData: PipelineExecutorJobData = {
      pipelineId,
      config,
      input,
    };

    const jobId = repeatOptions
      ? `pipeline-repeat-${config.name}`
      : `pipeline-${pipelineId}`;

    const jobOptions: {
      attempts?: number;
      backoff?: { type: string; delay: number };
      jobId?: string;
      repeat?: {
        pattern?: string;
        every?: number;
        startDate?: Date | number;
        endDate?: Date | number;
        limit?: number;
      };
    } = {
      attempts: config.retryPolicy?.attempts || 3,
      backoff: {
        type: 'exponential',
        delay: config.retryPolicy?.backoff || 5000,
      },
      jobId,
    };

    if (repeatOptions) {
      const repeatableJobs = await this.pipelineQueue.getJobSchedulers();
      const existingJob = repeatableJobs.find(
        (job) => job.id === jobId || job.key.includes(jobId),
      );

      if (existingJob) {
        this.logger.log(
          `Repeatable job for pipeline "${config.name}" already exists, skipping creation`,
        );
        return pipelineId;
      }

      jobOptions.repeat = {};
      if (repeatOptions.pattern) {
        jobOptions.repeat.pattern = repeatOptions.pattern;
        this.logger.log(
          `Pipeline ${pipelineId} will repeat with cron pattern: ${repeatOptions.pattern}`,
        );
      }
      if (repeatOptions.every) {
        jobOptions.repeat.every = repeatOptions.every;
        this.logger.log(
          `Pipeline ${pipelineId} will repeat every ${repeatOptions.every}ms`,
        );
      }
      if (repeatOptions.startDate) {
        jobOptions.repeat.startDate =
          typeof repeatOptions.startDate === 'string'
            ? new Date(repeatOptions.startDate).getTime()
            : repeatOptions.startDate.getTime();
      }
      if (repeatOptions.endDate) {
        jobOptions.repeat.endDate =
          typeof repeatOptions.endDate === 'string'
            ? new Date(repeatOptions.endDate).getTime()
            : repeatOptions.endDate.getTime();
      }
      if (repeatOptions.limit) {
        jobOptions.repeat.limit = repeatOptions.limit;
        this.logger.log(
          `Pipeline ${pipelineId} will repeat ${repeatOptions.limit} times`,
        );
      }
    }

    await this.pipelineQueue.add(
      JobType.PIPELINE_EXECUTOR,
      jobData,
      jobOptions,
    );

    this.logger.log(`Pipeline ${pipelineId} started successfully`);

    return pipelineId;
  }
}
