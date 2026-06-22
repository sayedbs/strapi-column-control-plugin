import type { Core } from '@strapi/strapi';

import { COMPONENTS, PLUGIN_ID } from '../constants';
import { registerPluginComponents } from './register-plugin-components';

type SchemaComponentEntry = {
  uid?: string;
  action?: string;
  attributes?: Array<{
    name?: string;
    action?: string;
    properties?: { components?: string[] };
  }>;
};

type CtbUpdatePayload = {
  components?: SchemaComponentEntry[];
  contentTypes?: unknown[];
};

function isPluginLayoutUid(uid: string | undefined): boolean {
  return typeof uid === 'string' && uid.startsWith(`plugin::${PLUGIN_ID}`);
}

function getBlocksAllowList(entry: SchemaComponentEntry): string[] | undefined {
  const blocksAttr = entry.attributes?.find(
    (attr) => attr.name === 'blocks' && attr.action !== 'delete'
  );
  const list = blocksAttr?.properties?.components;
  return Array.isArray(list) ? list : undefined;
}

function isPluginLayoutSchemaChange(entry: SchemaComponentEntry): boolean {
  if (!isPluginLayoutUid(entry.uid)) {
    return false;
  }
  if (entry.action === 'delete' || entry.action === 'create') {
    return true;
  }
  if (entry.action === 'update') {
    return (entry.attributes?.length ?? 0) > 0;
  }
  return false;
}

function payloadHasPluginComponentChanges(payload: CtbUpdatePayload): boolean {
  return (payload.components ?? []).some(isPluginLayoutSchemaChange);
}

/**
 * Re-applies column `blocks` allow-list from host Article/Page dynamic zones
 * (same rules as boot-time registerPluginComponents).
 */
export function syncColumnBlocksFromHost(strapi: Core.Strapi) {
  registerPluginComponents(strapi);
  strapi.log.debug(`[${PLUGIN_ID}] Column blocks allow-list synced from host dynamic zones`);
}

export function stripPluginComponentsFromPayload(payload: CtbUpdatePayload) {
  if (!Array.isArray(payload.components)) {
    return;
  }
  payload.components = payload.components.filter(
    (component) => !isPluginLayoutUid(component.uid)
  );
}

/**
 * CTB must not persist an empty column `blocks` allow-list (Strapi validation
 * requires at least one component on dynamic zones).
 */
export function assertNoPluginLayoutComponentFileWrites(payload: CtbUpdatePayload) {
  if (!Array.isArray(payload.components)) {
    return;
  }

  for (const entry of payload.components) {
    if (!isPluginLayoutUid(entry.uid)) {
      continue;
    }

    const blocksList = getBlocksAllowList(entry);
    if (blocksList !== undefined && blocksList.length === 0) {
      throw new Error(
        'Column blocks must allow at least one component. Restore a block type, or add/remove block types on the Article or Page dynamic zone instead.'
      );
    }
  }
}

const PLUGIN_ONLY_SAVE_MESSAGE =
  'Column block types are configured on the Article or Page dynamic zone (alongside Column control), not on the plugin Column component. ' +
  'Open Article → dynamic_zone → Add components → Finish → then click Save in the CTB top bar and wait for Strapi to restart.';

/**
 * Strip plugin layout writes, reject empty column blocks, and reject saves that
 * only touch plugin layout (before Zod validation runs).
 */
export function sanitizeCtbUpdatePayload(payload: CtbUpdatePayload) {
  const hadPluginChanges = payloadHasPluginComponentChanges(payload);

  assertNoPluginLayoutComponentFileWrites(payload);
  stripPluginComponentsFromPayload(payload);

  const hasHostChanges =
    (payload.contentTypes?.length ?? 0) > 0 || (payload.components?.length ?? 0) > 0;

  if (hadPluginChanges && !hasHostChanges) {
    throw new Error(PLUGIN_ONLY_SAVE_MESSAGE);
  }
}
