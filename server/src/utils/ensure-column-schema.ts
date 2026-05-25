import type { Core } from '@strapi/strapi';

import { COMPONENTS, PLUGIN_ID } from '../constants';

/**
 * Verifies layout.column column_class is integer (registered once in plugin register()).
 */
export function ensureColumnClassIsInteger(strapi: Core.Strapi) {
  const model = strapi.getModel(COMPONENTS.column);
  const columnClass = model.attributes?.column_class as
    | { type?: string; customField?: string }
    | undefined;

  if (columnClass?.type === 'integer' && !columnClass.customField) {
    strapi.log.info(`[${PLUGIN_ID}] layout.column column_class → integer (OK)`);
    return;
  }

  throw new Error(
    `[${PLUGIN_ID}] layout.column column_class must be type integer (no customField). ` +
      `Got type="${columnClass?.type ?? 'missing'}"` +
      (columnClass?.customField ? ` customField="${columnClass.customField}"` : '') +
      '. Rebuild strapi-column-control, run npm install in the demo app, delete .cache, and restart.'
  );
}
