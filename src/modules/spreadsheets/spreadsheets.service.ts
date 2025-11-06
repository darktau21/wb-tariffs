import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { KnexService } from '~/infrastructure/database/knex';
import {
  GoogleSpreadsheetTable,
  GoogleSpreadsheetInsert,
} from '~/infrastructure/database/knex/schema';
import { PaginationQueryDto } from '~/common/dto/pagination-query.dto';
import { CreateSpreadsheetDto } from './dto/create-spreadsheet.dto';

@Injectable()
export class SpreadsheetsService {
  private readonly logger = new Logger(SpreadsheetsService.name);

  constructor(private readonly knexService: KnexService) {}

  async create(
    createDto: CreateSpreadsheetDto,
  ): Promise<GoogleSpreadsheetTable> {
    try {
      const insertData: GoogleSpreadsheetInsert = {
        spreadsheet_id: createDto.spreadsheetId,
      };

      const [spreadsheet] = (await this.knexService
        .knex('google_spreadsheets')
        .insert(insertData)
        .returning('*')) as GoogleSpreadsheetTable[];

      this.logger.log(
        `Spreadsheet ${createDto.spreadsheetId} created successfully`,
      );

      return spreadsheet;
    } catch (error) {
      this.logger.error(
        `Failed to create spreadsheet ${createDto.spreadsheetId}: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw error;
    }
  }

  async delete(spreadsheetId: string): Promise<void> {
    try {
      const deletedCount = await this.knexService
        .knex('google_spreadsheets')
        .where('spreadsheet_id', spreadsheetId)
        .delete();

      if (deletedCount === 0) {
        throw new NotFoundException(
          `Spreadsheet with ID ${spreadsheetId} not found`,
        );
      }

      this.logger.log(`Spreadsheet ${spreadsheetId} deleted successfully`);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Failed to delete spreadsheet ${spreadsheetId}: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw error;
    }
  }

  async findAll(pagination: PaginationQueryDto): Promise<{
    data: GoogleSpreadsheetTable[];
    total: number;
    page: number;
    limit: number;
  }> {
    const { page = 1, limit = 10 } = pagination;
    const offset = (page - 1) * limit;

    const totalResult = (await this.knexService
      .knex('google_spreadsheets')
      .count('* as count')
      .first()) as unknown as { count: string | number } | undefined;
    const total = Number(totalResult?.count || 0);

    const spreadsheets = (await this.knexService
      .knex('google_spreadsheets')
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset)) as GoogleSpreadsheetTable[];

    return {
      data: spreadsheets,
      total,
      page,
      limit,
    };
  }

  async findAllWithoutPagination(): Promise<GoogleSpreadsheetTable[]> {
    const spreadsheets = (await this.knexService
      .knex('google_spreadsheets')
      .orderBy('created_at', 'desc')) as GoogleSpreadsheetTable[];

    return spreadsheets;
  }
}
