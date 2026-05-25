import type { Core, UID } from '@strapi/strapi';

type PopulateTree = Record<string, unknown>;

const cache = new Map<string, PopulateTree>();

/**
 * Mirrors @strapi/core document-service getDeepPopulate — recursive `on` fragments
 * for dynamic zones and nested components (including column-control → columns → blocks).
 */
export function buildDeepPopulate(
  strapi: Core.Strapi,
  uid: UID.Schema,
  opts: { relationalFields?: string[] } = {}
): PopulateTree {
  const cacheKey = `${uid}::${JSON.stringify(opts)}`;
  const cached = cache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const model = strapi.getModel(uid);
  if (!model?.attributes) {
    return {};
  }

  const result = Object.entries(model.attributes).reduce<PopulateTree>(
    (acc, [attributeName, attribute]) => {
      const attr = attribute as { type: string; component?: string; components?: string[] };

      switch (attr.type) {
        case 'relation':
          if ('unstable_virtual' in attr && (attr as { unstable_virtual?: boolean }).unstable_virtual) {
            break;
          }
          // Shallow `true` — avoids invalid `{ select: undefined }` on content API
          acc[attributeName] = opts.relationalFields
            ? { select: opts.relationalFields }
            : true;
          break;
        case 'media':
          acc[attributeName] = true;
          break;
        case 'component': {
          if (!attr.component) break;
          acc[attributeName] = {
            populate: buildDeepPopulate(strapi, attr.component as UID.Schema, opts),
          };
          break;
        }
        case 'dynamiczone': {
          const on = (attr.components ?? []).reduce<PopulateTree>((fragments, componentUID) => {
            fragments[componentUID] = {
              populate: buildDeepPopulate(strapi, componentUID as UID.Schema, opts),
            };
            return fragments;
          }, {});
          acc[attributeName] = { on };
          break;
        }
        default:
          break;
      }

      return acc;
    },
    {}
  );

  cache.set(cacheKey, result);
  return result;
}

export function isWildcardPopulate(populate: unknown): boolean {
  if (populate === '*' || populate === true) {
    return true;
  }
  if (typeof populate === 'string' && populate === '*') {
    return true;
  }
  return false;
}

/**
 * After REST sanitize, `populate=*` becomes `{ dynamic_zone: true, … }` (shallow).
 * Detect that and upgrade to full schema deep populate.
 */
export function isShallowPopulateFromWildcard(
  strapi: Core.Strapi,
  uid: UID.Schema,
  populate: unknown
): boolean {
  if (!populate || typeof populate !== 'object' || Array.isArray(populate)) {
    return false;
  }

  const model = strapi.getModel(uid);
  if (!model?.attributes) {
    return false;
  }

  return Object.entries(populate as Record<string, unknown>).some(
    ([key, value]) => {
      if (value !== true) {
        return false;
      }
      const attr = model.attributes[key] as { type?: string } | undefined;
      return attr?.type === 'dynamiczone' || attr?.type === 'component';
    }
  );
}

export function shouldUseDeepPopulate(
  strapi: Core.Strapi,
  uid: UID.Schema,
  populate: unknown
): boolean {
  return (
    isWildcardPopulate(populate) ||
    isShallowPopulateFromWildcard(strapi, uid, populate)
  );
}
