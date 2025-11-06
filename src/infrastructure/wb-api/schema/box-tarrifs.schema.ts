import z from 'zod';
import { SuccessResponseSchema } from './success.response';

const WarehouseBoxRatesSchema = z.object({
  boxDeliveryBase: z.string(),
  boxDeliveryCoefExpr: z.string(),
  boxDeliveryLiter: z.string(),
  boxDeliveryMarketplaceBase: z.string(),
  boxDeliveryMarketplaceCoefExpr: z.string(),
  boxDeliveryMarketplaceLiter: z.string(),
  boxStorageBase: z.string(),
  boxStorageCoefExpr: z.string(),
  boxStorageLiter: z.string(),
  geoName: z.string(),
  warehouseName: z.string(),
});

const WarehousesBoxRatesSchema = z.object({
  dtNextBox: z.string(),
  dtTillMax: z.string(),
  warehouseList: z.array(WarehouseBoxRatesSchema).nullable(),
});

export const BoxTarrifsSchema = SuccessResponseSchema(WarehousesBoxRatesSchema);

export type BoxTarrifs = z.infer<typeof BoxTarrifsSchema>;
export type WarehouseBoxRates = z.infer<typeof WarehouseBoxRatesSchema>;
export type WarehousesBoxRates = z.infer<typeof WarehousesBoxRatesSchema>;
