import contentBlock from './blocks/content-block.json';
import richTextBlock from './blocks/rich-text-block.json';
import textBlock from './blocks/text-block.json';
import column from './layout/column.json';
import columnControl from './layout/column-control.json';

/** Raw component JSON before `registerPluginComponents` adds uid, modelType, etc. */
export type PluginComponentDefinition = {
  category: string;
  modelName: string;
  schema: {
    collectionName: string;
    info: { displayName: string; description?: string };
    options?: Record<string, unknown>;
    attributes: Record<string, unknown>;
    config?: Record<string, unknown>;
    globalId?: string;
  };
};

/** Schemas registered in `register()` — Strapi 5 does not auto-load plugin `server/src/components/*.json`. */
export const PLUGIN_COMPONENT_DEFINITIONS: PluginComponentDefinition[] = [
  { category: 'layout', modelName: 'column-control', schema: columnControl },
  { category: 'layout', modelName: 'column', schema: column },
  { category: 'blocks', modelName: 'content-block', schema: contentBlock },
  { category: 'blocks', modelName: 'text-block', schema: textBlock },
  { category: 'blocks', modelName: 'rich-text-block', schema: richTextBlock },
];
