import type { Core } from '@strapi/strapi';

import { COMPONENTS, PLUGIN_ID } from '../constants';

const STORE_KEY = 'migrated-col-md-to-column-class-v1';

/**
 * Copies legacy `col_md` → `column_class` on layout.column component rows (one-time).
 */
export async function migrateColMdToColumnClass(strapi: Core.Strapi) {
  if (!strapi.getModel(COMPONENTS.column)) {
    return;
  }

  const ran = await strapi.store.get({
    type: 'plugin',
    name: PLUGIN_ID,
    key: STORE_KEY,
  });

  if (ran) {
    return;
  }

  try {
    const rows = (await strapi.db.query(COMPONENTS.column).findMany({})) as Record<
      string,
      unknown
    >[];

    let updated = 0;

    for (const row of rows) {
      if (row.id == null) {
        continue;
      }

      const legacy = row.col_md;
      if (legacy == null || typeof legacy !== 'number') {
        continue;
      }

      if (row.column_class != null) {
        continue;
      }

      await strapi.db.query(COMPONENTS.column).update({
        where: { id: row.id },
        data: {
          column_class: legacy,
        },
      });
      updated += 1;
    }

    if (updated > 0) {
      strapi.log.info(
        `[${PLUGIN_ID}] Migrated ${updated} column row(s): col_md → column_class`
      );
    }

    await strapi.store.set({
      type: 'plugin',
      name: PLUGIN_ID,
      key: STORE_KEY,
      value: true,
    });
  } catch (err) {
    strapi.log.warn(`[${PLUGIN_ID}] col_md → column_class migration skipped:`, err);
  }
}
