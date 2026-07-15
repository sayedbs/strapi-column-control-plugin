import { cloneDeep, upperFirst, camelCase } from 'lodash';
import type { Core, Struct, UID } from '@strapi/types';

import {
  PLUGIN_COMPONENT_DEFINITIONS,
  type PluginComponentDefinition,
} from '../components';
import { COMPONENTS, PLUGIN_ID } from '../constants';

const PLUGIN_NAMESPACE = `plugin::${PLUGIN_ID}` as const;

type DynamicZoneAttribute = {
  type: 'dynamiczone';
  components: string[];
};

function isDynamicZoneAttribute(value: unknown): value is DynamicZoneAttribute {
  return (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    (value as { type?: string }).type === 'dynamiczone' &&
    'components' in value &&
    Array.isArray((value as DynamicZoneAttribute).components)
  );
}

function formatPluginComponent(
  uid: UID.Component,
  category: string,
  modelName: string,
  schema: PluginComponentDefinition['schema']
): Struct.ComponentSchema {
  const next = cloneDeep(schema);
  return Object.assign(next, {
    __schema__: cloneDeep(schema),
    __filename__: `${modelName}.json`,
    uid,
    category,
    modelType: 'component' as const,
    modelName,
    plugin: PLUGIN_ID,
    globalId:
      schema.globalId ?? upperFirst(camelCase(`component_${uid}`)),
  }) as Struct.ComponentSchema;
}

type ComponentsRegistry = {
  get: (uid: UID.Component) => Struct.ComponentSchema | undefined;
  set: (uid: UID.Component, schema: Struct.ComponentSchema) => unknown;
};

/**
 * Register on first boot; on later sync (e.g. CTB Save) refresh the existing
 * schema in place — Strapi's components.set() rejects duplicate UIDs.
 */
function registerOrUpdateComponent(
  components: ComponentsRegistry,
  uid: UID.Component,
  schema: Struct.ComponentSchema
) {
  const existing = components.get(uid);
  if (existing) {
    Object.assign(existing, schema);
    return;
  }
  components.set(uid, schema);
}

function discoverColumnBlocksFromHost(strapi: Core.Strapi): string[] {
  const found = new Set<string>();

  for (const contentType of Object.values(strapi.contentTypes)) {
    for (const attribute of Object.values(contentType.attributes ?? {})) {
      if (!isDynamicZoneAttribute(attribute)) {
        continue;
      }
      if (!attribute.components.includes(COMPONENTS.columnControl)) {
        continue;
      }
      for (const uid of attribute.components) {
        if (uid !== COMPONENTS.columnControl) {
          found.add(uid);
        }
      }
    }
  }

  return [...found];
}

function getColumnBlockUids(strapi: Core.Strapi): string[] {
  const fromConfig = strapi.config.get(
    `plugin::${PLUGIN_ID}.columnBlocks`
  ) as string[] | undefined;

  const discovered = discoverColumnBlocksFromHost(strapi);
  const merged = [...new Set([...(fromConfig ?? []), ...discovered])];

  return merged.length ? merged : ['atoms.button', 'atoms.headline-text'];
}

function withColumnDynamicZone(
  schema: PluginComponentDefinition['schema'],
  columnBlocks: string[]
): PluginComponentDefinition['schema'] {
  const next = cloneDeep(schema);
  next.attributes.blocks = {
    type: 'dynamiczone',
    components: columnBlocks.filter(
      (uid) => !uid.includes('layout.column-control')
    ),
  };
  return next;
}

export function registerPluginComponents(strapi: Core.Strapi) {
  const columnBlocks = getColumnBlockUids(strapi);
  const components = strapi.get('components') as ComponentsRegistry;

  for (const { category, modelName, schema } of PLUGIN_COMPONENT_DEFINITIONS) {
    const uid = `${PLUGIN_NAMESPACE}.${category}.${modelName}` as UID.Component;
    const resolvedSchema =
      modelName === 'column'
        ? withColumnDynamicZone(schema, columnBlocks)
        : schema;

    registerOrUpdateComponent(
      components,
      uid,
      formatPluginComponent(uid, category, modelName, resolvedSchema)
    );
  }
}
