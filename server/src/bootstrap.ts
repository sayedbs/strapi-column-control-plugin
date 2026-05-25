import type { Core } from '@strapi/strapi';

import { COMPONENTS, PLUGIN_ID } from './constants';
import { repairStaleContentManagerConfig } from './utils/repair-content-manager-config';

const bootstrap = async ({ strapi }: { strapi: Core.Strapi }) => {
  assertComponentsRegistered(strapi);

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
    COMPONENTS.columnControl,
    COMPONENTS.column,
    COMPONENTS.contentBlock,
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
            container_type: 'container',
            columns: [
              {
                col_md: 6,
                blocks: [
                  {
                    block_kind: 'text',
                    title: 'Left column',
                    body: 'Column Control plugin — left column.',
                  },
                ],
              },
              {
                col_md: 6,
                blocks: [
                  {
                    block_kind: 'rich_text',
                    title: 'Right column',
                    rich_content: '<p>Column Control plugin — right column.</p>',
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
