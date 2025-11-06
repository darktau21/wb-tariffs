import { Injectable, Logger } from '@nestjs/common';
import { ISaveStrategy } from '../interfaces/save-strategy.interface';
import { WB_BOX_TARIFFS_SAVE_STRATEGIES_NAMES } from '../../configs/wb-box-tariffs.const';
import { NormalizedTariff } from './types';
import { SpreadsheetsService } from '~/modules/spreadsheets/spreadsheets.service';
import { GoogleSpreadsheetService } from '~/infrastructure/google-spreadsheet/google-spreadsheet.service';

const SHEET_NAME = 'stocks_coefs';
const DELAY_BETWEEN_GROUPS = 20_000;

const CHUNK_SIZE = 3;

function safeStringify(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }
  if (typeof value === 'string') {
    return value;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value);
    } catch {
      return '[object Object]';
    }
  }
  if (typeof value === 'symbol') {
    return value.toString();
  }
  if (typeof value === 'bigint') {
    return value.toString();
  }
  return '';
}

@Injectable()
export class SpreadsheetSaveStrategy implements ISaveStrategy<unknown> {
  readonly name = WB_BOX_TARIFFS_SAVE_STRATEGIES_NAMES.SPREADSHEET_SAVE;
  private readonly logger = new Logger(SpreadsheetSaveStrategy.name);

  constructor(
    private readonly spreadsheetsService: SpreadsheetsService,
    private readonly googleSpreadsheetService: GoogleSpreadsheetService,
  ) {}

  async save(data: NormalizedTariff[]): Promise<void> {
    this.logger.log(
      `Saving ${data.length} tariff records to Google Spreadsheets`,
    );

    try {
      const spreadsheets =
        await this.spreadsheetsService.findAllWithoutPagination();

      if (spreadsheets.length === 0) {
        this.logger.warn('No spreadsheets found in database');
        return;
      }

      this.logger.log(`Found ${spreadsheets.length} spreadsheets to update`);

      const chunks: Array<typeof spreadsheets> = [];
      for (let i = 0; i < spreadsheets.length; i += CHUNK_SIZE) {
        chunks.push(spreadsheets.slice(i, i + CHUNK_SIZE));
      }

      this.logger.log(
        `Processing ${spreadsheets.length} spreadsheets in ${chunks.length} group(s) of up to ${CHUNK_SIZE}`,
      );

      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        this.logger.log(
          `Processing group ${i + 1}/${chunks.length} (${chunk.length} spreadsheet(s))`,
        );

        await Promise.allSettled(
          chunk.map((spreadsheet) =>
            this.saveToSpreadsheet(spreadsheet, data).catch((error) => {
              const errorMessage =
                error instanceof Error ? error.message : String(error);
              this.logger.error(
                `Failed to save to spreadsheet ${spreadsheet.spreadsheet_id}: ${errorMessage}`,
              );
            }),
          ),
        );

        if (i < chunks.length - 1) {
          this.logger.log('Waiting 20 seconds before processing next group...');
          await this.delay(DELAY_BETWEEN_GROUPS);
        }
      }

      this.logger.log('Data saved to Google Spreadsheets successfully');
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Failed to save data to Google Spreadsheets: ${errorMessage}`,
      );
      throw error;
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private async saveToSpreadsheet(
    spreadsheet: {
      spreadsheet_id: string;
    },
    data: NormalizedTariff[],
  ): Promise<void> {
    const doc = await this.googleSpreadsheetService.loadSpreadsheet(
      spreadsheet.spreadsheet_id,
    );

    let sheet = doc.sheetsByTitle[SHEET_NAME];

    if (!sheet) {
      this.logger.log(
        `Sheet "${SHEET_NAME}" not found, creating it in spreadsheet ${spreadsheet.spreadsheet_id}`,
      );
      sheet = await this.googleSpreadsheetService.addSheet(
        spreadsheet.spreadsheet_id,
        {
          title: SHEET_NAME,
          headerValues: [
            'warehouseName',
            'geoName',
            'dtNextBox',
            'dtTillMax',
            'boxDeliveryBase',
            'boxDeliveryCoefExpr',
            'boxDeliveryLiter',
            'boxDeliveryMarketplaceBase',
            'boxDeliveryMarketplaceCoefExpr',
            'boxDeliveryMarketplaceLiter',
            'boxStorageBase',
            'boxStorageCoefExpr',
            'boxStorageLiter',
            'collectedAt',
          ],
        },
      );
      const updatedDoc = await this.googleSpreadsheetService.loadSpreadsheet(
        spreadsheet.spreadsheet_id,
      );
      sheet = updatedDoc.sheetsByTitle[SHEET_NAME];
      if (!sheet) {
        throw new Error(
          `Sheet "${SHEET_NAME}" was not found after creation in spreadsheet ${spreadsheet.spreadsheet_id}`,
        );
      }
    }

    await sheet.loadHeaderRow();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const rows = await sheet.getRows();
    const rowsToDelete: number[] = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const collectedAtValue: unknown = row.get('collectedAt');

      if (collectedAtValue) {
        try {
          let collectedAt: Date;
          if (collectedAtValue instanceof Date) {
            collectedAt = collectedAtValue;
          } else if (typeof collectedAtValue === 'string') {
            collectedAt = new Date(collectedAtValue);
          } else if (
            typeof collectedAtValue === 'number' ||
            typeof collectedAtValue === 'bigint'
          ) {
            collectedAt = new Date(Number(collectedAtValue));
          } else {
            const valueStr = safeStringify(collectedAtValue);
            collectedAt = new Date(valueStr);
          }

          if (!isNaN(collectedAt.getTime())) {
            collectedAt.setHours(0, 0, 0, 0);

            if (collectedAt.getTime() === today.getTime()) {
              rowsToDelete.push(i);
            }
          }
        } catch {
          const valueStr = safeStringify(collectedAtValue);
          this.logger.warn(
            `Failed to parse collectedAt date for row ${i}: ${valueStr}`,
          );
        }
      }
    }

    if (rowsToDelete.length > 0) {
      this.logger.log(
        `Deleting ${rowsToDelete.length} rows from today in spreadsheet ${spreadsheet.spreadsheet_id}`,
      );
      await this.googleSpreadsheetService.deleteRows(
        spreadsheet.spreadsheet_id,
        SHEET_NAME,
        rowsToDelete,
      );
      const updatedDoc = await this.googleSpreadsheetService.loadSpreadsheet(
        spreadsheet.spreadsheet_id,
      );
      sheet = updatedDoc.sheetsByTitle[SHEET_NAME];
      if (sheet) {
        await sheet.loadHeaderRow();
      }
    }

    if (data.length > 0) {
      this.logger.debug(
        `Preparing to add ${data.length} rows. Sample data: ${JSON.stringify(data[0] || {})}`,
      );

      const rowsData = data.map((tariff) => {
        let collectedAtStr: string;
        if (tariff.collectedAt instanceof Date) {
          collectedAtStr = tariff.collectedAt.toISOString();
        } else if (typeof tariff.collectedAt === 'string') {
          collectedAtStr = tariff.collectedAt;
        } else {
          const date = new Date(
            tariff.collectedAt as unknown as string | number,
          );
          collectedAtStr = isNaN(date.getTime())
            ? new Date().toISOString()
            : date.toISOString();
        }

        return {
          warehouseName: tariff.warehouseName,
          geoName: tariff.geoName,
          dtNextBox: tariff.dtNextBox,
          dtTillMax: tariff.dtTillMax,
          boxDeliveryBase: tariff.boxDeliveryBase,
          boxDeliveryCoefExpr: tariff.boxDeliveryCoefExpr,
          boxDeliveryLiter: tariff.boxDeliveryLiter,
          boxDeliveryMarketplaceBase: tariff.boxDeliveryMarketplaceBase,
          boxDeliveryMarketplaceCoefExpr: tariff.boxDeliveryMarketplaceCoefExpr,
          boxDeliveryMarketplaceLiter: tariff.boxDeliveryMarketplaceLiter,
          boxStorageBase: tariff.boxStorageBase,
          boxStorageCoefExpr: tariff.boxStorageCoefExpr,
          boxStorageLiter: tariff.boxStorageLiter,
          collectedAt: collectedAtStr,
        };
      });

      this.logger.debug(
        `Mapped rows data. First row: ${JSON.stringify(rowsData[0] || {})}`,
      );

      await this.googleSpreadsheetService.addRows(
        spreadsheet.spreadsheet_id,
        SHEET_NAME,
        {
          values: rowsData,
        },
      );

      this.logger.log(
        `Added ${data.length} rows to spreadsheet ${spreadsheet.spreadsheet_id}`,
      );
    }
  }
}
