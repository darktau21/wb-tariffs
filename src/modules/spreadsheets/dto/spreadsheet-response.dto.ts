import { Expose } from 'class-transformer';
import { GoogleSpreadsheetTable } from '~/infrastructure/database/knex/schema';

export class SpreadsheetResponseDto {
  @Expose()
  spreadsheetId: string;

  @Expose()
  createdAt: Date;

  @Expose()
  updatedAt: Date;

  constructor(spreadsheet: GoogleSpreadsheetTable) {
    this.spreadsheetId = spreadsheet.spreadsheet_id;
    this.createdAt = spreadsheet.created_at;
    this.updatedAt = spreadsheet.updated_at;
  }
}
