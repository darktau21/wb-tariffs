import { Injectable, Logger } from '@nestjs/common';
import { JWT } from 'google-auth-library';
import { GoogleSpreadsheet } from 'google-spreadsheet';
import { GoogleSpreadsheetWorksheet } from 'google-spreadsheet';
import { AppConfigService } from '~/config/config.service';

export interface AddSheetOptions {
  title: string;
  headerValues?: string[];
  index?: number;
  tabColor?: {
    red: number;
    green: number;
    blue: number;
  };
}

export interface AddRowsOptions {
  values: Array<Record<string, string | number | boolean | null | undefined>>;
  options?: {
    insert?: boolean;
    raw?: boolean;
  };
}

@Injectable()
export class GoogleSpreadsheetService {
  private readonly logger = new Logger(GoogleSpreadsheetService.name);

  constructor(private readonly configService: AppConfigService) {}

  private createAuthClient(): JWT {
    const privateKey = this.configService
      .get('GOOGLE_PRIVATE_KEY')
      .replace(/\\n/g, '\n');
    const email = this.configService.get('GOOGLE_EMAIL');

    return new JWT({
      email,
      key: privateKey,
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });
  }

  async loadSpreadsheet(spreadsheetId: string): Promise<GoogleSpreadsheet> {
    try {
      const authClient = this.createAuthClient();
      const doc = new GoogleSpreadsheet(spreadsheetId, authClient);
      await doc.loadInfo();
      this.logger.log(
        `Spreadsheet loaded: ${doc.title} (ID: ${spreadsheetId})`,
      );
      return doc;
    } catch (error) {
      this.logger.error(
        `Failed to load spreadsheet ${spreadsheetId}: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw error;
    }
  }

  async addSheet(
    spreadsheetId: string,
    options: AddSheetOptions,
  ): Promise<GoogleSpreadsheetWorksheet> {
    try {
      const doc = await this.loadSpreadsheet(spreadsheetId);
      const sheet = await doc.addSheet({
        title: options.title,
        headerValues: options.headerValues,
        index: options.index,
        tabColor: options.tabColor,
      });
      this.logger.log(
        `Sheet "${options.title}" added to spreadsheet ${spreadsheetId}`,
      );
      return sheet;
    } catch (error) {
      this.logger.error(
        `Failed to add sheet "${options.title}" to spreadsheet ${spreadsheetId}: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw error;
    }
  }

  async deleteSheet(
    spreadsheetId: string,
    sheetId: number | string,
  ): Promise<void> {
    try {
      const doc = await this.loadSpreadsheet(spreadsheetId);
      let sheet: GoogleSpreadsheetWorksheet | undefined;

      if (typeof sheetId === 'number') {
        sheet = doc.sheetsByIndex[sheetId];
      } else {
        sheet = doc.sheetsByTitle[sheetId];
      }

      if (!sheet) {
        throw new Error(
          `Sheet with ID/title "${sheetId}" not found in spreadsheet ${spreadsheetId}`,
        );
      }

      await sheet.delete();
      this.logger.log(
        `Sheet "${sheet.title}" (ID: ${sheetId}) deleted from spreadsheet ${spreadsheetId}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to delete sheet ${sheetId} from spreadsheet ${spreadsheetId}: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw error;
    }
  }

  async addRows(
    spreadsheetId: string,
    sheetId: number | string,
    options: AddRowsOptions,
  ): Promise<void> {
    try {
      const doc = await this.loadSpreadsheet(spreadsheetId);
      let sheet: GoogleSpreadsheetWorksheet | undefined;

      if (typeof sheetId === 'number') {
        sheet = doc.sheetsByIndex[sheetId];
      } else {
        sheet = doc.sheetsByTitle[sheetId];
      }

      if (!sheet) {
        throw new Error(
          `Sheet with ID/title "${sheetId}" not found in spreadsheet ${spreadsheetId}`,
        );
      }

      try {
        await sheet.loadHeaderRow();
      } catch (error) {
        this.logger.warn(
          `Could not load header row for sheet "${sheet.title}": ${error instanceof Error ? error.message : String(error)}. Proceeding anyway.`,
        );
      }

      const rowsData = options.values.map((row) => {
        const convertedRow: Record<string, string | number | boolean | null> =
          {};
        for (const [key, value] of Object.entries(row)) {
          if (value === undefined || value === null) {
            convertedRow[key] = null;
          } else {
            convertedRow[key] = value;
          }
        }
        return convertedRow;
      });

      if (rowsData.length === 0) {
        this.logger.warn('No rows to add');
        return;
      }

      this.logger.debug(
        `Adding ${rowsData.length} rows to sheet "${sheet.title}". First row sample: ${JSON.stringify(rowsData[0] || {})}`,
      );
      this.logger.debug(
        `Sheet headers: ${JSON.stringify(sheet.headerValues || [])}`,
      );

      const result = await sheet.addRows(rowsData, options.options);

      this.logger.debug(
        `addRows returned: ${result ? `${result.length} rows` : 'no result'}`,
      );
      this.logger.log(
        `Added ${options.values.length} rows to sheet "${sheet.title}" in spreadsheet ${spreadsheetId}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to add rows to sheet ${sheetId} in spreadsheet ${spreadsheetId}: ${error instanceof Error ? error.message : String(error)}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    }
  }

  async deleteRows(
    spreadsheetId: string,
    sheetId: number | string,
    rowIndices: number[],
  ): Promise<void> {
    try {
      const doc = await this.loadSpreadsheet(spreadsheetId);
      let sheet: GoogleSpreadsheetWorksheet | undefined;

      if (typeof sheetId === 'number') {
        sheet = doc.sheetsByIndex[sheetId];
      } else {
        sheet = doc.sheetsByTitle[sheetId];
      }

      if (!sheet) {
        throw new Error(
          `Sheet with ID/title "${sheetId}" not found in spreadsheet ${spreadsheetId}`,
        );
      }

      try {
        await sheet.loadHeaderRow();
      } catch {
        this.logger.warn(
          `Could not load header row for sheet "${sheet.title}". Proceeding anyway.`,
        );
      }

      const dataStartIndex = 1;

      const validIndices = [...rowIndices]
        .filter((idx) => idx >= 0)
        .sort((a, b) => a - b);

      if (validIndices.length === 0) {
        this.logger.warn('No valid row indices provided for deletion');
        return;
      }

      const ranges: Array<{ start: number; end: number }> = [];
      let rangeStart = validIndices[0];
      let rangeEnd = validIndices[0];

      for (let i = 1; i < validIndices.length; i++) {
        if (validIndices[i] === rangeEnd + 1) {
          rangeEnd = validIndices[i];
        } else {
          ranges.push({ start: rangeStart, end: rangeEnd + 1 });
          rangeStart = validIndices[i];
          rangeEnd = validIndices[i];
        }
      }
      ranges.push({ start: rangeStart, end: rangeEnd + 1 });

      ranges.reverse();

      const requests = ranges.map((range) => ({
        deleteDimension: {
          range: {
            sheetId: sheet.sheetId,
            dimension: 'ROWS',

            startIndex: range.start + dataStartIndex,
            endIndex: range.end + dataStartIndex,
          },
        },
      }));

      if (requests.length > 0) {
        await doc.sheetsApi.post(':batchUpdate', {
          json: {
            requests,
          },
        });

        this.logger.log(
          `Deleted ${validIndices.length} rows in ${ranges.length} range(s) from sheet "${sheet.title}" in spreadsheet ${spreadsheetId}`,
        );
      }
    } catch (error) {
      this.logger.error(
        `Failed to delete rows from sheet ${sheetId} in spreadsheet ${spreadsheetId}: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw error;
    }
  }

  async getSheet(
    spreadsheetId: string,
    sheetId: number | string,
  ): Promise<GoogleSpreadsheetWorksheet> {
    try {
      const doc = await this.loadSpreadsheet(spreadsheetId);
      let sheet: GoogleSpreadsheetWorksheet | undefined;

      if (typeof sheetId === 'number') {
        sheet = doc.sheetsByIndex[sheetId];
      } else {
        sheet = doc.sheetsByTitle[sheetId];
      }

      if (!sheet) {
        throw new Error(
          `Sheet with ID/title "${sheetId}" not found in spreadsheet ${spreadsheetId}`,
        );
      }

      return sheet;
    } catch (error) {
      this.logger.error(
        `Failed to get sheet ${sheetId} from spreadsheet ${spreadsheetId}: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw error;
    }
  }
}
