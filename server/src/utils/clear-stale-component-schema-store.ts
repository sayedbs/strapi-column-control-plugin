import type { Core } from '@strapi/strapi';

import { COMPONENTS, PLUGIN_ID } from '../constants';

const STORE_KEY = 'cleared-stale-column-customfield-schema';

/**
 * Removes Strapi core-store entries that may cache an old customField col_md definition.
 */
export async function clearStaleColumnComponentSchemaStore(strapi: Core.Strapi) {
  const ran = await strapi.store.get({
    type: 'plugin',
    name: PLUGIN_ID,
    key: STORE_KEY,
  });

  if (ran) {
    return;
  }

  const knex = strapi.db.connection;
  const table = 'strapi_core_store_settings';

  try {
    if (!(await knex.schema.hasTable(table))) {
      return;
    }

    const uid = COMPONENTS.column;
    const patterns = [
      `%${uid}%`,
      '%column-col-md%',
      '%components_layout_columns%',
    ];

    let deleted = 0;
    for (const pattern of patterns) {
      const count = await knex(table).where('key', 'like', pattern).delete();
      deleted += count;
    }

    if (deleted > 0) {
      strapi.log.info(
        `[${PLUGIN_ID}] Removed ${deleted} stale core-store schema/config row(s) for layout.column`
      );
    }

    await strapi.store.set({
      type: 'plugin',
      name: PLUGIN_ID,
      key: STORE_KEY,
      value: true,
    });
  } catch (err) {
    strapi.log.warn(`[${PLUGIN_ID}] Core-store schema cleanup skipped:`, err);
  }
}
