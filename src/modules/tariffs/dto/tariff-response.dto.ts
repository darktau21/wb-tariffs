import { Expose } from 'class-transformer';
import { TariffTable } from '~/infrastructure/database/knex/schema';

export class TariffResponseDto {
  @Expose()
  id: string;
  @Expose()
  warehouseName: string;
  @Expose()
  geoName: string;
  @Expose()
  dtNextBox: string;
  @Expose()
  dtTillMax: string;
  @Expose()
  boxDeliveryBase: string;
  @Expose()
  boxDeliveryCoefExpr: string;
  @Expose()
  boxDeliveryLiter: string;
  @Expose()
  boxDeliveryMarketplaceBase: string;
  @Expose()
  boxDeliveryMarketplaceCoefExpr: string;
  @Expose()
  boxDeliveryMarketplaceLiter: string;
  @Expose()
  boxStorageBase: string;
  @Expose()
  boxStorageCoefExpr: string;
  @Expose()
  boxStorageLiter: string;
  @Expose()
  collectedAt: Date;
  @Expose()
  createdAt: Date;
  @Expose()
  updatedAt: Date;

  constructor(tariff: TariffTable) {
    this.id = tariff.id;
    this.warehouseName = tariff.warehouse_name;
    this.geoName = tariff.geo_name;
    this.dtNextBox = tariff.dt_next_box;
    this.dtTillMax = tariff.dt_till_max;
    this.boxDeliveryBase = tariff.box_delivery_base;
    this.boxDeliveryCoefExpr = tariff.box_delivery_coef_expr;
    this.boxDeliveryLiter = tariff.box_delivery_liter;
    this.boxDeliveryMarketplaceBase = tariff.box_delivery_marketplace_base;
    this.boxDeliveryMarketplaceCoefExpr =
      tariff.box_delivery_marketplace_coef_expr;
    this.boxDeliveryMarketplaceLiter = tariff.box_delivery_marketplace_liter;
    this.boxStorageBase = tariff.box_storage_base;
    this.boxStorageCoefExpr = tariff.box_storage_coef_expr;
    this.boxStorageLiter = tariff.box_storage_liter;
    this.collectedAt = tariff.collected_at;
    this.createdAt = tariff.created_at;
    this.updatedAt = tariff.updated_at;
  }
}
