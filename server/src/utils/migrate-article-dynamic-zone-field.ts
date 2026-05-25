import type { Core } from '@strapi/strapi';

import { PLUGIN_ID } from '../constants';

const ARTICLE_UID = 'api::article.article';
const STORE_KEY = 'migrated-article-bu-to-dynamic_zone';

/**
 * Renaming Article `bu` → `dynamic_zone` leaves existing DZ rows keyed by `field`.
 * One-time update of the components join table.
 */
export async function migrateArticleBuToDynamicZone(strapi: Core.Strapi) {
  if (!strapi.contentType(ARTICLE_UID)) {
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

  const model = strapi.getModel(ARTICLE_UID);
  const table = `${model.collectionName}_cmps`;

  try {
    const knex = strapi.db.connection;
    if (!(await knex.schema.hasTable(table))) {
      return;
    }

    const updated = await knex(table).where({ field: 'bu' }).update({ field: 'dynamic_zone' });

    if (updated > 0) {
      strapi.log.info(
        `[${PLUGIN_ID}] Migrated ${updated} article dynamic-zone link(s): bu → dynamic_zone`
      );
    }

    await strapi.store.set({
      type: 'plugin',
      name: PLUGIN_ID,
      key: STORE_KEY,
      value: true,
    });
  } catch (err) {
    strapi.log.warn(`[${PLUGIN_ID}] Article DZ field migration skipped:`, err);
  }
}
