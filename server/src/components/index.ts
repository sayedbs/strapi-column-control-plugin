import column from './layout/column.json';
import columnControlConfiguration from './layout/column-control-configuration.json';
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
  {
    category: 'layout',
    modelName: 'column-control-configuration',
    schema: columnControlConfiguration,
  },
  { category: 'layout', modelName: 'column-control', schema: columnControl },
  { category: 'layout', modelName: 'column', schema: column },
];
