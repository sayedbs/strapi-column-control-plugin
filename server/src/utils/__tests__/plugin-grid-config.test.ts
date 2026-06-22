import { describe, expect, it } from 'vitest';

import { DEFAULT_GRID_COLUMNS, DEFAULT_MAX_GRID_COLUMNS } from '../../constants';
import { resolvePluginGridConfig } from '../plugin-grid-config';

describe('resolvePluginGridConfig', () => {
  it('uses defaults when config omitted', () => {
    expect(resolvePluginGridConfig()).toEqual({
      gridColumns: DEFAULT_GRID_COLUMNS,
      maxGridColumns: DEFAULT_MAX_GRID_COLUMNS,
    });
  });

  it('clamps gridColumns to maxGridColumns', () => {
    expect(resolvePluginGridConfig({ gridColumns: 20, maxGridColumns: 16 })).toEqual({
      gridColumns: 16,
      maxGridColumns: 16,
    });
  });

  it('ignores invalid numbers', () => {
    expect(
      resolvePluginGridConfig({
        gridColumns: Number.NaN,
        maxGridColumns: 'bad' as unknown as number,
      })
    ).toEqual({
      gridColumns: DEFAULT_GRID_COLUMNS,
      maxGridColumns: DEFAULT_MAX_GRID_COLUMNS,
    });
  });

  it('enforces minimum of 1', () => {
    expect(resolvePluginGridConfig({ gridColumns: 0, maxGridColumns: 0 })).toEqual({
      gridColumns: 1,
      maxGridColumns: 1,
    });
  });
});
