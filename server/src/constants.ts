export const PLUGIN_ID = 'strapi-column-control';

/** Bootstrap row: sum of all column_class in one column-control block must not exceed this. */
export const COLUMN_SPAN_MAX = 12;

/** Use in host app Dynamic Zone `components` arrays */
export const COMPONENTS = {
  columnControl: `plugin::${PLUGIN_ID}.layout.column-control`,
  columnControlConfiguration: `plugin::${PLUGIN_ID}.layout.column-control-configuration`,
  column: `plugin::${PLUGIN_ID}.layout.column`,
} as const;
