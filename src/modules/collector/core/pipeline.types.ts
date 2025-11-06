export enum JobType {
  PIPELINE_EXECUTOR = 'pipeline-executor',
  COLLECT = 'collect',
  PROCESS = 'process',
  SAVE = 'save',
}

export interface PipelineConfig {
  name: string;
  collectStrategy: string;
  processStrategy: string;
  saveStrategies: string[];
  parallelSave?: boolean;
  retryPolicy?: {
    attempts: number;
    backoff: number;
  };
}

export interface PipelineRepeatOptions {
  pattern?: string; // Cron pattern (e.g., "0 0 * * *" for daily at midnight)
  every?: number; // Repeat every N milliseconds
  startDate?: Date | string; // Start date for the repeat job
  endDate?: Date | string; // End date for the repeat job
  limit?: number; // Maximum number of times to repeat
}

export interface CollectJobData {
  pipelineId: string;
  strategyName: string;
  input: unknown;
}

export interface ProcessJobData {
  pipelineId: string;
  strategyName: string;
  collectedData: unknown;
}

export interface SaveJobData {
  pipelineId: string;
  strategyName: string;
  processedData: unknown;
}

export interface PipelineExecutorJobData {
  pipelineId: string;
  config: PipelineConfig;
  input: unknown;
}

export const PIPELINE_EXECUTOR_QUEUE_NAME = 'pipeline-executor';
export const COLLECTOR_QUEUE_NAME = 'collector';
export const PROCESSOR_QUEUE_NAME = 'processor';
export const SAVER_QUEUE_NAME = 'saver';
