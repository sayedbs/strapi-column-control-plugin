import type { Core } from '@strapi/strapi';

import { COMPONENTS, PLUGIN_ID } from '../constants';

/**
 * Sets Content Manager mainField to admin_label so each repeatable column shows
 * "Column 1 · col-md-6" instead of an untitled "Column" row.
 */
export async function configureColumnComponentCm(strapi: Core.Strapi) {
  const cm = strapi.plugin('content-manager');
  const component = strapi.getModel(COMPONENTS.column);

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
            label: 'Column title',
            visible: false,
            editable: false,
          },
          list: { label: 'Column title' },
        },
        column_class: {
          edit: {
            label: 'Column width (md)',
            description:
              'Bootstrap col-md-{1–12} (stored as column_class). All columns in this row must total 12 or less (e.g. 10+1 OK, 10+3 blocked).',
            visible: true,
            editable: true,
          },
          list: { label: 'Width (md)' },
        },
      },
      layouts: {
        edit: [
          [{ name: 'column_class', size: 12 }],
          [{ name: 'blocks', size: 12 }],
        ],
        list: existing.layouts?.list ?? [],
      },
    });

    strapi.log.info(`[${PLUGIN_ID}] Column component CM mainField → admin_label`);
  } catch (err) {
    strapi.log.warn(`[${PLUGIN_ID}] Column component CM configuration skipped:`, err);
  }
}
