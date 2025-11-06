import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTableIfNotExists('tariffs', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('warehouse_name', 255).notNullable();
    table.string('geo_name', 255).notNullable();
    table.string('dt_next_box', 255).notNullable();
    table.string('dt_till_max', 255).notNullable();
    table.string('box_delivery_base', 255).notNullable();
    table.string('box_delivery_coef_expr', 500).notNullable();
    table.string('box_delivery_liter', 255).notNullable();
    table.string('box_delivery_marketplace_base', 255).notNullable();
    table.string('box_delivery_marketplace_coef_expr', 500).notNullable();
    table.string('box_delivery_marketplace_liter', 255).notNullable();
    table.string('box_storage_base', 255).notNullable();
    table.string('box_storage_coef_expr', 500).notNullable();
    table.string('box_storage_liter', 255).notNullable();
    table.timestamp('collected_at').notNullable().defaultTo(knex.fn.now());
    table.timestamps(true, true);

    // Индексы для быстрого поиска
    table.index('warehouse_name');
    table.index('geo_name');
    table.index('collected_at');
    table.index(['warehouse_name', 'collected_at']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('tariffs');
}
