import { cloneDeep, upperFirst, camelCase } from 'lodash';
import type { Core, Struct, UID } from '@strapi/types';

import {
  PLUGIN_COMPONENT_DEFINITIONS,
  type PluginComponentDefinition,
} from '../components';
import { PLUGIN_ID } from '../constants';

const PLUGIN_NAMESPACE = `plugin::${PLUGIN_ID}` as const;

function formatPluginComponent(
  uid: UID.Component,
  category: string,
  modelName: string,
  schema: PluginComponentDefinition['schema']
): Struct.ComponentSchema {
  return Object.assign(schema, {
    __schema__: cloneDeep(schema),
    uid,
    category,
    modelType: 'component' as const,
    modelName,
    plugin: PLUGIN_ID,
    globalId:
      schema.globalId ?? upperFirst(camelCase(`component_${uid}`)),
  });
}

export function registerPluginComponents(strapi: Core.Strapi) {
  for (const { category, modelName, schema } of PLUGIN_COMPONENT_DEFINITIONS) {
    const uid = `${PLUGIN_NAMESPACE}.${category}.${modelName}` as UID.Component;
    strapi.get('components').set(uid, formatPluginComponent(uid, category, modelName, schema));
  }
}
