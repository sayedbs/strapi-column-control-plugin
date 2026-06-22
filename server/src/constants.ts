export const PLUGIN_ID = 'strapi-column-control';

/** Default row span total (Bootstrap 12-column grid). */
export const DEFAULT_GRID_COLUMNS = 12;

/** Upper bound for gridColumns and column_class integer field. */
export const DEFAULT_MAX_GRID_COLUMNS = 24;

/** @deprecated use DEFAULT_GRID_COLUMNS or plugin config gridColumns */
export const COLUMN_SPAN_MAX = DEFAULT_GRID_COLUMNS;

/** Use in host app Dynamic Zone `components` arrays */
export const COMPONENTS = {
  columnControl: `plugin::${PLUGIN_ID}.layout.column-control`,
  columnControlConfiguration: `plugin::${PLUGIN_ID}.layout.column-control-configuration`,
  column: `plugin::${PLUGIN_ID}.layout.column`,
} as const;
