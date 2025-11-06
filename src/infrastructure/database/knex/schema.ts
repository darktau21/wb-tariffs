import { Knex } from 'knex';

export interface TariffTable {
  id: string;
  warehouse_name: string;
  geo_name: string;
  dt_next_box: string;
  dt_till_max: string;
  box_delivery_base: string;
  box_delivery_coef_expr: string;
  box_delivery_liter: string;
  box_delivery_marketplace_base: string;
  box_delivery_marketplace_coef_expr: string;
  box_delivery_marketplace_liter: string;
  box_storage_base: string;
  box_storage_coef_expr: string;
  box_storage_liter: string;
  collected_at: Date;
  created_at: Date;
  updated_at: Date;
}

export interface TariffInsert {
  warehouse_name: string;
  geo_name: string;
  dt_next_box: string;
  dt_till_max: string;
  box_delivery_base: string;
  box_delivery_coef_expr: string;
  box_delivery_liter: string;
  box_delivery_marketplace_base: string;
  box_delivery_marketplace_coef_expr: string;
  box_delivery_marketplace_liter: string;
  box_storage_base: string;
  box_storage_coef_expr: string;
  box_storage_liter: string;
  collected_at?: Date;
}

export interface GoogleSpreadsheetTable {
  spreadsheet_id: string;
  created_at: Date;
  updated_at: Date;
}

export interface GoogleSpreadsheetInsert {
  spreadsheet_id: string;
}

declare module 'knex/types/tables' {
  interface Tables {
    tariffs: TariffTable;
    tariffs_composite: Knex.CompositeTableType<
      TariffTable,
      TariffInsert,
      Partial<TariffTable>
    >;
    google_spreadsheets: GoogleSpreadsheetTable;
    google_spreadsheets_composite: Knex.CompositeTableType<
      GoogleSpreadsheetTable,
      GoogleSpreadsheetInsert,
      Partial<GoogleSpreadsheetTable>
    >;
  }
}
