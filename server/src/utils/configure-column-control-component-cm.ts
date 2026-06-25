import type { Core } from '@strapi/strapi';

import { COMPONENTS, PLUGIN_ID } from '../constants';

/**
 * Sets Content Manager mainField to admin_label so each Column control block in a
 * parent Dynamic Zone shows "Column control · N columns" instead of a blank title.
 */
export async function configureColumnControlComponentCm(strapi: Core.Strapi) {
  const cm = strapi.plugin('content-manager');
  const component = strapi.getModel(COMPONENTS.columnControl);

  if (!cm || !component) {
    return;
  }

  try {
    const existing = await cm.service('components').findConfiguration(component);

    await cm.service('components').updateConfiguration(component, {
      settings: {
        ...existing.settings,
        mainField: 'admin_label',
      },
      metadatas: {
        ...existing.metadatas,
        admin_label: {
          edit: {
            label: 'Block title',
            visible: false,
            editable: false,
          },
          list: { label: 'Block title' },
        },
      },
      layouts: existing.layouts,
    });

    strapi.log.info(`[${PLUGIN_ID}] Column control component CM mainField → admin_label`);
  } catch (err) {
    strapi.log.warn(`[${PLUGIN_ID}] Column control component CM configuration skipped:`, err);
  }
}
