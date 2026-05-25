import type { Core } from '@strapi/strapi';
import { errors } from '@strapi/utils';

import { COMPONENTS, COLUMN_SPAN_MAX, PLUGIN_ID } from '../constants';
import {
  findColumnSpanViolations,
  formatColumnSpanViolationMessage,
} from './column-span';

type DocumentMiddlewareCtx = {
  action: string;
  uid?: string;
  params?: Record<string, unknown>;
};

const WRITE_ACTIONS = new Set(['create', 'update', 'clone', 'publish']);

function extractWritePayload(params: Record<string, unknown> | undefined): unknown {
  if (!params) {
    return null;
  }
  if (params.data != null && typeof params.data === 'object') {
    return params.data;
  }
  return params;
}

/**
 * Rejects document writes when any column-control row has column_class sum > 12.
 */
export function registerColumnSpanValidation(strapi: Core.Strapi) {
  strapi.documents.use(async (ctx, next) => {
    const { action, params } = ctx as DocumentMiddlewareCtx;

    if (!WRITE_ACTIONS.has(action)) {
      return next();
    }

    const payload = extractWritePayload(params);
    if (!payload) {
      return next();
    }

    const violations = findColumnSpanViolations(payload);

    if (violations.length > 0) {
      const uid = ctx.uid ? ` (${ctx.uid})` : '';
      throw new errors.ApplicationError(
        `${formatColumnSpanViolationMessage(violations)}${uid}`,
        { status: 400 }
      );
    }

    return next();
  });

  strapi.log.info(
    `[${PLUGIN_ID}] Column span validation active (max ${COLUMN_SPAN_MAX} per row, components: ${COMPONENTS.columnControl})`
  );
}
