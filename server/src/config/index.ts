import {
  DEFAULT_GRID_COLUMNS,
  DEFAULT_MAX_GRID_COLUMNS,
} from '../constants';
import type { ColumnControlPluginConfig } from '../utils/plugin-grid-config';
import { resolvePluginGridConfig } from '../utils/plugin-grid-config';

const defaults = resolvePluginGridConfig();

export default {
  default: {
    gridColumns: defaults.gridColumns,
    maxGridColumns: defaults.maxGridColumns,
  } satisfies ColumnControlPluginConfig,
  validator(config: ColumnControlPluginConfig) {
    if (config.columnBlocks !== undefined && !Array.isArray(config.columnBlocks)) {
      throw new Error('columnBlocks must be an array of component UIDs');
    }
    if (
      config.columnBlocks?.some((uid) => typeof uid !== 'string' || !uid.length)
    ) {
      throw new Error('columnBlocks entries must be non-empty strings');
    }

    if (config.maxGridColumns !== undefined) {
      if (
        typeof config.maxGridColumns !== 'number' ||
        !Number.isFinite(config.maxGridColumns) ||
        config.maxGridColumns < 1 ||
        config.maxGridColumns > 48
      ) {
        throw new Error('maxGridColumns must be an integer between 1 and 48');
      }
    }

    const maxGrid =
      typeof config.maxGridColumns === 'number'
        ? Math.round(config.maxGridColumns)
        : DEFAULT_MAX_GRID_COLUMNS;

    if (config.gridColumns !== undefined) {
      if (
        typeof config.gridColumns !== 'number' ||
        !Number.isFinite(config.gridColumns) ||
        config.gridColumns < 1 ||
        config.gridColumns > maxGrid
      ) {
        throw new Error(
          `gridColumns must be an integer between 1 and maxGridColumns (${maxGrid})`
        );
      }
    }

    resolvePluginGridConfig({
      gridColumns: config.gridColumns ?? DEFAULT_GRID_COLUMNS,
      maxGridColumns: config.maxGridColumns ?? DEFAULT_MAX_GRID_COLUMNS,
    });
  },
};
