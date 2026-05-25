import type { Core } from '@strapi/strapi';

import { COMPONENTS, PLUGIN_ID } from '../constants';

/**
 * Verifies layout.column col_md is integer (registered once in plugin register()).
 */
export function ensureColumnColMdIsInteger(strapi: Core.Strapi) {
  const model = strapi.getModel(COMPONENTS.column);
  const colMd = model.attributes?.col_md as { type?: string; customField?: string } | undefined;

  if (colMd?.type === 'integer' && !colMd.customField) {
    strapi.log.info(`[${PLUGIN_ID}] layout.column col_md → integer (OK)`);
    return;
  }

  throw new Error(
    `[${PLUGIN_ID}] layout.column col_md must be type integer (no customField). ` +
      `Got type="${colMd?.type ?? 'missing'}"` +
      (colMd?.customField ? ` customField="${colMd.customField}"` : '') +
      '. Rebuild strapi-column-control, run npm install in the demo app, delete .cache, and restart.'
  );
}
