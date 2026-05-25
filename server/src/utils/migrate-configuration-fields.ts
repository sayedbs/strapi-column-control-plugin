import type { Core } from '@strapi/strapi';

import { COMPONENTS, PLUGIN_ID } from '../constants';
import type { ContainerPaddingMode, GutterMode } from './bootstrap-layout-mapper';

const STORE_KEY = 'migrated-configuration-padding-gutter-v2';

function toContainerPadding(row: Record<string, unknown>): ContainerPaddingMode {
  const current = row.container_padding;
  if (current === 'no_padding' || current === 'remove') {
    return 'no_padding';
  }
  if (current === 'keep_mobile') {
    return 'default';
  }
  if (current === 'default') {
    return 'default';
  }
  return row.no_padding === true ? 'no_padding' : 'default';
}

function toGutter(row: Record<string, unknown>): GutterMode {
  const current = row.gutter;
  if (current === 'no_gutter' || current === 'remove' || current === 'g-0') {
    return 'no_gutter';
  }
  if (current === 'keep_mobile') {
    return 'default';
  }
  if (current === 'default') {
    return 'default';
  }
  return row.no_gutter === true ? 'no_gutter' : 'default';
}

function needsMigration(row: Record<string, unknown>): boolean {
  return (
    row.container_padding !== toContainerPadding(row) ||
    row.gutter !== toGutter(row) ||
    row.no_padding != null ||
    row.no_gutter != null
  );
}

/**
 * Migrates legacy booleans and old enum values to default | no_padding | no_gutter.
 */
export async function migrateConfigurationFields(strapi: Core.Strapi) {
  if (!strapi.getModel(COMPONENTS.columnControlConfiguration)) {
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
    const rows = (await strapi.db
      .query(COMPONENTS.columnControlConfiguration)
      .findMany({})) as Record<string, unknown>[];

    let updated = 0;

    for (const row of rows) {
      if (!needsMigration(row) || row.id == null) {
        continue;
      }

      await strapi.db.query(COMPONENTS.columnControlConfiguration).update({
        where: { id: row.id },
        data: {
          container_padding: toContainerPadding(row),
          gutter: toGutter(row),
        },
      });
      updated += 1;
    }

    if (updated > 0) {
      strapi.log.info(
        `[${PLUGIN_ID}] Migrated ${updated} configuration row(s) to container_padding / gutter enums`
      );
    }

    await strapi.store.set({
      type: 'plugin',
      name: PLUGIN_ID,
      key: STORE_KEY,
      value: true,
    });
  } catch (err) {
    strapi.log.warn(`[${PLUGIN_ID}] Configuration field migration skipped:`, err);
  }
}
