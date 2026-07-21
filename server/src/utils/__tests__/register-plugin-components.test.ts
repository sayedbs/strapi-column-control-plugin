import type { Core } from '@strapi/strapi';
import { describe, expect, it } from 'vitest';

import { COMPONENTS } from '../../constants';
import { registerPluginComponents } from '../register-plugin-components';

function createMockStrapi(options?: {
  dynamicZoneComponents?: string[];
  columnBlocksConfig?: string[];
}): {
  strapi: Core.Strapi;
  components: Map<string, { attributes?: Record<string, unknown> }>;
} {
  const components = new Map<string, { attributes?: Record<string, unknown> }>();
  const dzComponents = options?.dynamicZoneComponents ?? [
    COMPONENTS.columnControl,
    'atoms.button',
    'atoms.headline-text',
  ];

  const strapi = {
    contentTypes: {
      'api::article.article': {
        attributes: {
          dynamic_zone: {
            type: 'dynamiczone',
            components: dzComponents,
          },
        },
      },
    },
    config: {
      get: (key: string) =>
        key === 'plugin::strapi-column-control.columnBlocks'
          ? options?.columnBlocksConfig
          : undefined,
    },
    get: (name: string) => {
      if (name === 'components') {
        return {
          get: (uid: string) => components.get(uid),
          set: (uid: string, schema: { attributes?: Record<string, unknown> }) => {
            if (components.has(uid)) {
              throw new Error(`Component ${uid} has already been registered.`);
            }
            components.set(uid, schema);
          },
        };
      }
      return undefined;
    },
    log: { debug: () => undefined, info: () => undefined },
  } as unknown as Core.Strapi;

  return { strapi, components };
}

describe('registerPluginComponents', () => {
  it('registers all layout plugin components', () => {
    const { strapi, components } = createMockStrapi();
    registerPluginComponents(strapi);

    expect(components.has(COMPONENTS.columnControl)).toBe(true);
    expect(components.has(COMPONENTS.columnControlConfiguration)).toBe(true);
    expect(components.has(COMPONENTS.column)).toBe(true);
  });

  it('derives column blocks from host dynamic zone', () => {
    const { strapi, components } = createMockStrapi({
      dynamicZoneComponents: [
        COMPONENTS.columnControl,
        'atoms.button',
        'atoms.url',
      ],
    });
    registerPluginComponents(strapi);

    const column = components.get(COMPONENTS.column);
    const blocks = column?.attributes?.blocks as { components?: string[] };
    expect(blocks?.components).toEqual(['atoms.button', 'atoms.url']);
    expect(blocks?.components).not.toContain(COMPONENTS.columnControl);
  });

  it('merges config columnBlocks with discovered uids', () => {
    const { strapi, components } = createMockStrapi({
      dynamicZoneComponents: [COMPONENTS.columnControl, 'atoms.button'],
      columnBlocksConfig: ['atoms.custom'],
    });
    registerPluginComponents(strapi);

    const blocks = (components.get(COMPONENTS.column)?.attributes?.blocks as { components?: string[] })
      ?.components;
    expect(blocks).toContain('atoms.button');
    expect(blocks).toContain('atoms.custom');
  });

  it('falls back to demo defaults when no host dz and no config', () => {
    const { strapi, components } = createMockStrapi({
      dynamicZoneComponents: [],
    });
    strapi.contentTypes = {} as Core.Strapi['contentTypes'];
    registerPluginComponents(strapi);

    const blocks = (components.get(COMPONENTS.column)?.attributes?.blocks as { components?: string[] })
      ?.components;
    expect(blocks).toEqual(['atoms.button', 'atoms.headline-text']);
  });

  it('does not throw when called twice (CTB sync path)', () => {
    const { strapi } = createMockStrapi();
    registerPluginComponents(strapi);
    expect(() => registerPluginComponents(strapi)).not.toThrow();
  });

  it('updates column blocks allow-list on second call without re-set', () => {
    const { strapi, components } = createMockStrapi({
      dynamicZoneComponents: [COMPONENTS.columnControl, 'atoms.button'],
    });
    registerPluginComponents(strapi);

    const firstColumn = components.get(COMPONENTS.column);
    expect(
      (firstColumn?.attributes?.blocks as { components?: string[] })?.components
    ).toEqual(['atoms.button']);

    const article = strapi.contentTypes['api::article.article'] as {
      attributes: { dynamic_zone: { type: string; components: string[] } };
    };
    article.attributes.dynamic_zone.components = [
      COMPONENTS.columnControl,
      'atoms.button',
      'atoms.heading',
    ];

    registerPluginComponents(strapi);

    const secondColumn = components.get(COMPONENTS.column);
    expect(secondColumn).toBe(firstColumn);
    expect(
      (secondColumn?.attributes?.blocks as { components?: string[] })?.components
    ).toEqual(['atoms.button', 'atoms.heading']);
  });
});
