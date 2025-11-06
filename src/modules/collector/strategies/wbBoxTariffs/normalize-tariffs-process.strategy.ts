import { Injectable, Logger } from '@nestjs/common';
import { IProcessStrategy } from '../interfaces/process-strategy.interface';
import { BoxTarrifs } from '~/infrastructure/wb-api/schema/box-tarrifs.schema';
import { WB_BOX_TARIFFS_PROCESS_STRATEGY_NAME } from '../../configs/wb-box-tariffs.const';
import { NormalizedTariff } from './types';

function parseCoefficient(value: string): number {
  if (value === '-') {
    return Infinity;
  }
  const normalizedValue = value.replace(',', '.');
  const parsed = parseFloat(normalizedValue);
  return isNaN(parsed) ? Infinity : parsed;
}

@Injectable()
export class NormalizeTariffsProcessStrategy
  implements IProcessStrategy<BoxTarrifs, NormalizedTariff[]>
{
  readonly name = WB_BOX_TARIFFS_PROCESS_STRATEGY_NAME;
  private readonly logger = new Logger(NormalizeTariffsProcessStrategy.name);

  process(data: BoxTarrifs): NormalizedTariff[] {
    console.log('Processing and normalizing tariffs');
    this.logger.log('Processing and normalizing tariffs');

    const warehouses = data.response.data.warehouseList;

    if (!warehouses || warehouses.length === 0) {
      this.logger.warn('No warehouses found in tariffs data');
      return [];
    }

    const normalized: NormalizedTariff[] = warehouses.map((warehouse) => ({
      ...warehouse,
      dtNextBox: data.response.data.dtNextBox,
      dtTillMax: data.response.data.dtTillMax,
      collectedAt: new Date(),
    }));

    normalized.sort((a, b) => {
      const coef1 = parseCoefficient(a.boxDeliveryCoefExpr);
      const coef2 = parseCoefficient(b.boxDeliveryCoefExpr);
      if (coef1 !== coef2) {
        return coef1 - coef2;
      }

      const marketplaceCoef1 = parseCoefficient(
        a.boxDeliveryMarketplaceCoefExpr,
      );
      const marketplaceCoef2 = parseCoefficient(
        b.boxDeliveryMarketplaceCoefExpr,
      );
      if (marketplaceCoef1 !== marketplaceCoef2) {
        return marketplaceCoef1 - marketplaceCoef2;
      }

      const storageCoef1 = parseCoefficient(a.boxStorageCoefExpr);
      const storageCoef2 = parseCoefficient(b.boxStorageCoefExpr);
      return storageCoef1 - storageCoef2;
    });

    this.logger.log(
      `Normalized and sorted ${normalized.length} tariff records`,
    );

    return normalized;
  }
}
