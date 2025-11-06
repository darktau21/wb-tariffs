import { Expose, Type } from 'class-transformer';

export class PaginatedMetaDto {
  @Expose()
  page: number;
  @Expose()
  limit: number;
  @Expose()
  total: number;
  @Expose()
  totalPages: number;
  @Expose()
  hasNextPage: boolean;
  @Expose()
  hasPreviousPage: boolean;
}

export class PaginatedResponseDto<T> {
  @Expose()
  data: T[];
  @Expose()
  @Type(() => PaginatedMetaDto)
  meta: PaginatedMetaDto;

  constructor(data: T[], total: number, page: number, limit: number) {
    this.data = data;
    this.meta = new PaginatedMetaDto();
    this.meta.page = page;
    this.meta.limit = limit;
    this.meta.total = total;
    this.meta.totalPages = Math.ceil(total / limit);
    this.meta.hasNextPage = page < Math.ceil(total / limit);
    this.meta.hasPreviousPage = page > 1;
  }
}
