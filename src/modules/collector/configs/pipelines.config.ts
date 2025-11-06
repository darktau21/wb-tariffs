import { PipelineConfig } from '../core/pipeline.types';
import {
  WB_BOX_TARIFFS_COLLECT_STRATEGY_NAME,
  WB_BOX_TARIFFS_PIPELINE_NAME,
  WB_BOX_TARIFFS_PROCESS_STRATEGY_NAME,
  WB_BOX_TARIFFS_SAVE_STRATEGIES_NAMES,
} from './wb-box-tariffs.const';

export const PIPELINES: Record<string, PipelineConfig> = {
  WB_BOX_TARIFFS: {
    name: WB_BOX_TARIFFS_PIPELINE_NAME,
    collectStrategy: WB_BOX_TARIFFS_COLLECT_STRATEGY_NAME,
    processStrategy: WB_BOX_TARIFFS_PROCESS_STRATEGY_NAME,
    saveStrategies: [
      WB_BOX_TARIFFS_SAVE_STRATEGIES_NAMES.SPREADSHEET_SAVE,
      WB_BOX_TARIFFS_SAVE_STRATEGIES_NAMES.DATABASE_SAVE,
    ],
    parallelSave: true,
    retryPolicy: {
      attempts: 3,
      backoff: 5000,
    },
  },
};
