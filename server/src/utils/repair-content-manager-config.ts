import type { Core } from '@strapi/strapi';

import { COMPONENTS, PLUGIN_ID } from '../constants';

/** Legacy app-level UIDs (pre-plugin) */
const OBSOLETE_COMPONENT_UIDS = [
  'layout.column-control',
  'layout.column',
  'blocks.content-block',
  'blocks.text-block',
  'blocks.rich-text-block',
];

/** Plugin component UIDs — reset CM layout when schema changes (e.g. customField → integer) */
const PLUGIN_COMPONENT_UIDS = [
  COMPONENTS.column,
  COMPONENTS.columnControl,
  COMPONENTS.columnControlConfiguration,
];

const CONTENT_TYPES_WITH_DZ = ['api::page.page', 'api::article.article'];

/**
 * Deletes stale Content Manager layouts (wrong UIDs or outdated field types).
 */
export async function repairStaleContentManagerConfig(strapi: Core.Strapi) {
  const store = strapi.store({ type: 'plugin', name: 'content_manager' });

  for (const uid of [...OBSOLETE_COMPONENT_UIDS, ...PLUGIN_COMPONENT_UIDS]) {
    try {
      await store.delete({ key: `configuration_components::${uid}` });
    } catch {
      // ignore missing keys
    }
  }

  for (const uid of CONTENT_TYPES_WITH_DZ) {
    try {
      await store.delete({ key: `configuration_content_types::${uid}` });
    } catch {
      // ignore
    }
  }

  const cm = strapi.plugin('content-manager');
  if (!cm) {
    return;
  }

  try {
    await cm.service('components').syncConfigurations();
    await cm.service('content-types').syncConfigurations();
    strapi.log.info(
      `[${PLUGIN_ID}] Content Manager configuration repaired (plugin component layouts reset)`
    );
  } catch (err) {
    strapi.log.warn(`[${PLUGIN_ID}] Content Manager sync failed:`, err);
  }
}
