export const WB_BOX_TARIFFS_PIPELINE_NAME = 'wb-box-tariffs';
export const WB_BOX_TARIFFS_COLLECT_STRATEGY_NAME = 'wb-box-tariffs-collect';
export const WB_BOX_TARIFFS_PROCESS_STRATEGY_NAME = 'normalize-tariffs-process';
export const WB_BOX_TARIFFS_SAVE_STRATEGIES_NAMES = {
  LOG_SAVE: 'log-save',
  DATABASE_SAVE: 'database-save',
  SPREADSHEET_SAVE: 'spreadsheet-save',
} as const;
