import { Injectable, Logger } from '@nestjs/common';
import { KnexService } from '~/infrastructure/database/knex';
import { TariffTable } from '~/infrastructure/database/knex/schema';
import { PaginationQueryDto } from '~/common/dto/pagination-query.dto';

@Injectable()
export class TariffsService {
  private readonly logger = new Logger(TariffsService.name);

  constructor(private readonly knexService: KnexService) {}

  async findAll(pagination: PaginationQueryDto): Promise<{
    data: TariffTable[];
    total: number;
    page: number;
    limit: number;
  }> {
    const { page = 1, limit = 10 } = pagination;
    const offset = (page - 1) * limit;

    const totalResult = (await this.knexService
      .knex('tariffs')
      .count('* as count')
      .first()) as unknown as { count: string | number } | undefined;
    const total = Number(totalResult?.count || 0);

    const tariffs = (await this.knexService
      .knex('tariffs')
      .orderBy('collected_at', 'desc')
      .orderBy('warehouse_name', 'asc')
      .limit(limit)
      .offset(offset)) as TariffTable[];

    return {
      data: tariffs,
      total,
      page,
      limit,
    };
  }
}
