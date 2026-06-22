import { describe, expect, it } from 'vitest';

import { COMPONENTS } from '../../constants';
import {
  assertNoPluginLayoutComponentFileWrites,
  sanitizeCtbUpdatePayload,
  stripPluginComponentsFromPayload,
} from '../sync-column-blocks-from-host';

describe('sanitizeCtbUpdatePayload', () => {
  it('allows host component create without plugin entries', () => {
    const payload = {
      components: [
        {
          action: 'create',
          uid: 'atoms.heading',
          attributes: [{ action: 'create', name: 'title', properties: { type: 'string' } }],
        },
      ],
      contentTypes: [],
    };
    expect(() => sanitizeCtbUpdatePayload(payload as Parameters<typeof sanitizeCtbUpdatePayload>[0])).not.toThrow();
    expect(payload.components).toHaveLength(1);
    expect(payload.components[0].uid).toBe('atoms.heading');
  });

  it('strips plugin layout components but keeps host updates', () => {
    const payload = {
      components: [
        {
          action: 'update',
          uid: COMPONENTS.column,
          attributes: [
            {
              action: 'update',
              name: 'blocks',
              properties: { type: 'dynamiczone', components: ['atoms.button'] },
            },
          ],
        },
        {
          action: 'create',
          uid: 'atoms.heading',
        },
      ],
      contentTypes: [{ action: 'update', uid: 'api::article.article' }],
    };
    sanitizeCtbUpdatePayload(payload);
    expect(payload.components?.some((c) => c.uid?.startsWith('plugin::'))).toBe(false);
    expect(payload.components?.some((c) => c.uid === 'atoms.heading')).toBe(true);
    expect(payload.contentTypes).toHaveLength(1);
  });

  it('rejects plugin-only saves', () => {
    const payload = {
      components: [
        {
          action: 'update',
          uid: COMPONENTS.column,
          attributes: [
            {
              action: 'update',
              name: 'blocks',
              properties: { type: 'dynamiczone', components: ['atoms.button'] },
            },
          ],
        },
      ],
      contentTypes: [],
    };
    expect(() => sanitizeCtbUpdatePayload(payload)).toThrow(/Article or Page dynamic zone/);
  });

  it('rejects empty column blocks allow-list', () => {
    const payload = {
      components: [
        {
          action: 'update',
          uid: COMPONENTS.column,
          attributes: [
            {
              action: 'update',
              name: 'blocks',
              properties: { type: 'dynamiczone', components: [] },
            },
          ],
        },
      ],
    };
    expect(() => assertNoPluginLayoutComponentFileWrites(payload)).toThrow(
      /at least one component/
    );
  });

  it('stripPluginComponentsFromPayload removes all plugin layout uids', () => {
    const payload = {
      components: [
        { uid: COMPONENTS.columnControl, action: 'update' },
        { uid: COMPONENTS.column, action: 'update' },
        { uid: 'atoms.text', action: 'create' },
      ],
    };
    stripPluginComponentsFromPayload(payload);
    expect(payload.components?.map((c) => c.uid)).toEqual(['atoms.text']);
  });
});
