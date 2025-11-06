import { Controller, Get, Query } from '@nestjs/common';
import { TariffsService } from './tariffs.service';
import { PaginationQueryDto } from '~/common/dto/pagination-query.dto';
import { PaginatedResponseDto } from '~/common/dto/paginated-response.dto';
import { TariffResponseDto } from './dto/tariff-response.dto';

@Controller('tariffs')
export class TariffsController {
  constructor(private readonly tariffsService: TariffsService) {}

  @Get()
  async findAll(
    @Query() pagination: PaginationQueryDto,
  ): Promise<PaginatedResponseDto<TariffResponseDto>> {
    const result = await this.tariffsService.findAll(pagination);
    const tariffDtos = result.data.map(
      (tariff) => new TariffResponseDto(tariff),
    );
    return new PaginatedResponseDto(
      tariffDtos,
      result.total,
      result.page,
      result.limit,
    );
  }
}
