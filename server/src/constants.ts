export const PLUGIN_ID = 'strapi-column-control';

/** Use in host app Dynamic Zone `components` arrays */
export const COMPONENTS = {
  columnControl: `plugin::${PLUGIN_ID}.layout.column-control`,
  column: `plugin::${PLUGIN_ID}.layout.column`,
  contentBlock: `plugin::${PLUGIN_ID}.blocks.content-block`,
  textBlock: `plugin::${PLUGIN_ID}.blocks.text-block`,
  richTextBlock: `plugin::${PLUGIN_ID}.blocks.rich-text-block`,
} as const;
