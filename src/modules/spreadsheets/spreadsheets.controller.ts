import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { SpreadsheetsService } from './spreadsheets.service';
import { CreateSpreadsheetDto } from './dto/create-spreadsheet.dto';
import { PaginationQueryDto } from '~/common/dto/pagination-query.dto';
import { PaginatedResponseDto } from '~/common/dto/paginated-response.dto';
import { SpreadsheetResponseDto } from './dto/spreadsheet-response.dto';

@Controller('spreadsheets')
export class SpreadsheetsController {
  constructor(private readonly spreadsheetsService: SpreadsheetsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Body() createDto: CreateSpreadsheetDto,
  ): Promise<SpreadsheetResponseDto> {
    const spreadsheet = await this.spreadsheetsService.create(createDto);
    return new SpreadsheetResponseDto(spreadsheet);
  }

  @Delete(':spreadsheetId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(@Param('spreadsheetId') spreadsheetId: string): Promise<void> {
    await this.spreadsheetsService.delete(spreadsheetId);
  }

  @Get()
  async findAll(
    @Query() pagination: PaginationQueryDto,
  ): Promise<PaginatedResponseDto<SpreadsheetResponseDto>> {
    const result = await this.spreadsheetsService.findAll(pagination);
    const spreadsheetDtos = result.data.map(
      (spreadsheet) => new SpreadsheetResponseDto(spreadsheet),
    );
    return new PaginatedResponseDto(
      spreadsheetDtos,
      result.total,
      result.page,
      result.limit,
    );
  }
}
