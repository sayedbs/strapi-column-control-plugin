import type { Core } from '@strapi/strapi';

/** App-level UIDs removed when moving schemas into the plugin */
const OBSOLETE_COMPONENT_UIDS = [
  'layout.column-control',
  'layout.column',
  'blocks.content-block',
  'blocks.text-block',
  'blocks.rich-text-block',
];

const CONTENT_TYPES_WITH_DZ = ['api::page.page', 'api::article.article'];

/**
 * Deletes Content Manager layouts that still reference pre-plugin component UIDs.
 * Fixes 500 on /content-manager/content-types/.../configuration and list views.
 */
export async function repairStaleContentManagerConfig(strapi: Core.Strapi) {
  const store = strapi.store({ type: 'plugin', name: 'content_manager' });

  for (const uid of OBSOLETE_COMPONENT_UIDS) {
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
    strapi.log.info('[strapi-column-control] Content Manager configuration repaired');
  } catch (err) {
    strapi.log.warn('[strapi-column-control] Content Manager sync failed:', err);
  }
}
