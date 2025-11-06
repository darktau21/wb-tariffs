import { Injectable, Logger } from '@nestjs/common';
import { ISaveStrategy } from '../interfaces/save-strategy.interface';
import { WB_BOX_TARIFFS_SAVE_STRATEGIES_NAMES } from '../../configs/wb-box-tariffs.const';
import { NormalizedTariff } from './types';
import { KnexService } from '~/infrastructure/database/knex';
import { TariffInsert } from '~/infrastructure/database/knex/schema';

@Injectable()
export class DatabaseSaveStrategy implements ISaveStrategy<unknown> {
  readonly name = WB_BOX_TARIFFS_SAVE_STRATEGIES_NAMES.DATABASE_SAVE;
  private readonly logger = new Logger(DatabaseSaveStrategy.name);

  constructor(private readonly knexService: KnexService) {}

  async save(data: NormalizedTariff[]): Promise<void> {
    this.logger.log(`Saving ${data.length} tariff records to database`);

    const tariffInserts: TariffInsert[] = data.map((tariff) => ({
      warehouse_name: tariff.warehouseName,
      geo_name: tariff.geoName,
      dt_next_box: tariff.dtNextBox,
      dt_till_max: tariff.dtTillMax,
      box_delivery_base: tariff.boxDeliveryBase,
      box_delivery_coef_expr: tariff.boxDeliveryCoefExpr,
      box_delivery_liter: tariff.boxDeliveryLiter,
      box_delivery_marketplace_base: tariff.boxDeliveryMarketplaceBase,
      box_delivery_marketplace_coef_expr: tariff.boxDeliveryMarketplaceCoefExpr,
      box_delivery_marketplace_liter: tariff.boxDeliveryMarketplaceLiter,
      box_storage_base: tariff.boxStorageBase,
      box_storage_coef_expr: tariff.boxStorageCoefExpr,
      box_storage_liter: tariff.boxStorageLiter,
      collected_at: tariff.collectedAt,
    }));

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    await this.knexService.knex.transaction(async (trx) => {
      const deletedCount = await trx('tariffs')
        .where('collected_at', '>=', today)
        .delete();

      if (deletedCount > 0) {
        this.logger.log(
          `Deleted ${deletedCount} existing tariff records from today`,
        );
      }

      if (tariffInserts.length > 0) {
        await trx('tariffs').insert(tariffInserts);
      }
    });

    this.logger.log('Data saved to database successfully');
  }
}
