import { createRequire } from 'node:module';
import path from 'node:path';

import type { Core } from '@strapi/strapi';

import { PLUGIN_ID } from '../constants';
import {
  sanitizeCtbUpdatePayload,
  syncColumnBlocksFromHost,
} from './sync-column-blocks-from-host';

const ctbRequire = createRequire(__filename);

type CtbSchemaController = {
  updateSchema: (ctx: {
    request: { body?: { data?: Parameters<typeof sanitizeCtbUpdatePayload>[0] } };
    send: (body: unknown, status?: number) => void;
    conflict: (message: string) => void;
    body?: unknown;
  }) => Promise<void>;
};

type SchemaHandler = {
  uid?: string;
  flush: () => Promise<void>;
  rollback: () => Promise<void>;
};

type SchemaBuilder = {
  components: Map<string, SchemaHandler>;
  writeFiles: () => Promise<void>;
};

function isPluginColumnControlUid(uid: string | undefined): boolean {
  return typeof uid === 'string' && uid.startsWith(`plugin::${PLUGIN_ID}`);
}

let schemaBuilderFlushPatched = false;

function loadSchemaBuilderFactory(): ((...args: unknown[]) => SchemaBuilder) | null {
  try {
    const pkgJson = ctbRequire.resolve('@strapi/content-type-builder/package.json');
    const builderPath = path.join(
      path.dirname(pkgJson),
      'dist/server/services/schema-builder/index.js'
    );
    const mod = ctbRequire(builderPath) as {
      default?: (...args: unknown[]) => SchemaBuilder;
    };
    return mod.default ?? (mod as unknown as (...args: unknown[]) => SchemaBuilder);
  } catch {
    return null;
  }
}

function patchSchemaBuilderFlush() {
  if (schemaBuilderFlushPatched) {
    return false;
  }

  const createBuilder = loadSchemaBuilderFactory();
  if (!createBuilder) {
    return false;
  }

  const patchedCreateBuilder = function patchedCreateBuilder(...args: unknown[]) {
    const builder = createBuilder(...args);
    const originalWriteFiles = builder.writeFiles.bind(builder);

    builder.writeFiles = async () => {
      for (const handler of builder.components.values()) {
        if (isPluginColumnControlUid(handler.uid)) {
          handler.flush = async () => undefined;
          handler.rollback = async () => undefined;
        }
      }
      return originalWriteFiles();
    };

    return builder;
  } as typeof createBuilder;

  const pkgJson = ctbRequire.resolve('@strapi/content-type-builder/package.json');
  const builderPath = path.join(
    path.dirname(pkgJson),
    'dist/server/services/schema-builder/index.js'
  );
  const mod = ctbRequire(builderPath) as { default?: unknown };
  mod.default = patchedCreateBuilder;
  schemaBuilderFlushPatched = true;

  return true;
}

/**
 * Patches Content-Type Builder so plugin layout components are not written to
 * disk and invalid plugin-only saves fail with a clear message before Zod runs.
 */
export function registerContentTypeBuilderPatch(strapi: Core.Strapi) {
  const ctPlugin = strapi.plugin('content-type-builder');
  if (!ctPlugin) {
    return;
  }

  const schemaController = ctPlugin.controllers?.schema as unknown as
    | CtbSchemaController
    | undefined;

  if (!schemaController?.updateSchema) {
    strapi.log.warn(
      `[${PLUGIN_ID}] Content-Type Builder patch skipped: schema controller missing`
    );
    return;
  }

  const builderPatched = patchSchemaBuilderFlush();
  const originalControllerUpdate = schemaController.updateSchema.bind(schemaController);

  schemaController.updateSchema = async (ctx) => {
    const data = ctx.request.body?.data;
    if (data) {
      try {
        sanitizeCtbUpdatePayload(data);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return ctx.send({ error: message }, 400);
      }
    }

    try {
      await originalControllerUpdate(ctx);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      strapi.log.warn(`[${PLUGIN_ID}] CTB update-schema failed: ${message}`);
      return ctx.send({ error: message }, 400);
    }

    syncColumnBlocksFromHost(strapi);
  };

  strapi.log.info(
    `[${PLUGIN_ID}] Content-Type Builder patch active (edit Article/Page dynamic zone for column blocks; plugin layout is read-only${builderPatched ? '; schema-builder flush guarded' : ''})`
  );
}
