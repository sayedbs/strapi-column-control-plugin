import type { Core } from '@strapi/strapi';

import { buildDeepPopulate, shouldUseDeepPopulate } from './build-deep-populate';

type DocumentMiddlewareCtx = {
  action: string;
  uid: string;
  params?: { populate?: unknown };
};

/**
 * When REST clients use `populate=*`, expand to schema-aware deep populate so
 * column-control → columns → blocks dynamic zones return all entries.
 */
export function registerDocumentDeepPopulate(strapi: Core.Strapi) {
  strapi.documents.use(async (ctx, next) => {
    const { action, uid, params } = ctx as DocumentMiddlewareCtx;

    if (!params || (action !== 'findOne' && action !== 'find')) {
      return next();
    }

    if (!shouldUseDeepPopulate(strapi, uid as never, params.populate)) {
      return next();
    }

    params.populate = buildDeepPopulate(strapi, uid as never) as never;

    return next();
  });
}
