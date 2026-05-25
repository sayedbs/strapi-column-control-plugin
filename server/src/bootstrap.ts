import type { Core } from '@strapi/strapi';

import { COMPONENTS, PLUGIN_ID } from './constants';
import { repairStaleContentManagerConfig } from './utils/repair-content-manager-config';
import { migrateArticleBuToDynamicZone } from './utils/migrate-article-dynamic-zone-field';
import { migrateConfigurationFields } from './utils/migrate-configuration-fields';
import { registerDocumentDeepPopulate } from './utils/register-document-deep-populate';

const bootstrap = async ({ strapi }: { strapi: Core.Strapi }) => {
  assertComponentsRegistered(strapi);
  registerDocumentDeepPopulate(strapi);

  await migrateArticleBuToDynamicZone(strapi);
  await migrateConfigurationFields(strapi);
  await repairStaleContentManagerConfig(strapi);

  strapi.log.info(
    `[${PLUGIN_ID}] Components: ${Object.values(COMPONENTS).join(', ')}`
  );

  strapi.server.httpServer?.once('listening', () => {
    void seedDemoPageIfPresent(strapi);
  });
};

function assertComponentsRegistered(strapi: Core.Strapi) {
  for (const uid of [
    COMPONENTS.columnControlConfiguration,
    COMPONENTS.columnControl,
    COMPONENTS.column,
  ]) {
    if (!strapi.getModel(uid)) {
      throw new Error(
        `[${PLUGIN_ID}] Component not registered: ${uid}. Check server/src/components/ and rebuild the plugin.`
      );
    }
  }
}

async function seedDemoPageIfPresent(strapi: Core.Strapi) {
  const pageUid = 'api::page.page';
  if (!strapi.contentType(pageUid)) {
    return;
  }

  try {
    const existing = await strapi.db.query(pageUid).findOne({
      where: { slug: 'home' },
      select: ['id'],
    });

    if (existing) {
      return;
    }

    const docs = strapi.documents(pageUid as never);
    await docs.create({
      data: {
        title: 'Home',
        slug: 'home',
        sections: [
          {
            __component: COMPONENTS.columnControl,
            configuration: {
              container_width: 'default',
              container_padding: 'default',
              gutter: 'default',
            },
            columns: [
              {
                col_md: 6,
                blocks: [
                  {
                    __component: 'atoms.headline-text',
                    editor_text: [
                      {
                        type: 'paragraph',
                        children: [{ type: 'text', text: 'Left column' }],
                      },
                    ],
                  },
                ],
              },
              {
                col_md: 6,
                blocks: [
                  {
                    __component: 'atoms.button',
                    title: 'Right column',
                    button_text: 'Learn more',
                    style: 'primary',
                  },
                ],
              },
            ],
          },
        ],
      },
      status: 'published',
    });
    strapi.log.info(`[${PLUGIN_ID}] Seeded demo Page “home”`);
  } catch (err) {
    strapi.log.warn(`[${PLUGIN_ID}] Demo seed skipped:`, err);
  }
}

export default bootstrap;
