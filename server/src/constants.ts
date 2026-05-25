export const PLUGIN_ID = 'strapi-column-control';

/** Use in host app Dynamic Zone `components` arrays */
export const COMPONENTS = {
  columnControl: `plugin::${PLUGIN_ID}.layout.column-control`,
  columnControlConfiguration: `plugin::${PLUGIN_ID}.layout.column-control-configuration`,
  column: `plugin::${PLUGIN_ID}.layout.column`,
} as const;
