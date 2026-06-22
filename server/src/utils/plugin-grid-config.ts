import type { Core } from '@strapi/strapi';

import {
  DEFAULT_GRID_COLUMNS,
  DEFAULT_MAX_GRID_COLUMNS,
  PLUGIN_ID,
} from '../constants';

export type PluginGridConfig = {
  /** Max sum of column_class per column-control row. */
  gridColumns: number;
  /** Cap for gridColumns and each column_class integer. */
  maxGridColumns: number;
};

export type ColumnControlPluginConfig = {
  columnBlocks?: string[];
  gridColumns?: number;
  maxGridColumns?: number;
};

function clampInt(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function resolvePluginGridConfig(
  raw?: Pick<ColumnControlPluginConfig, 'gridColumns' | 'maxGridColumns'>
): PluginGridConfig {
  const maxGridColumns = clampInt(
    raw?.maxGridColumns,
    DEFAULT_MAX_GRID_COLUMNS,
    1,
    48
  );
  const gridColumns = clampInt(raw?.gridColumns, DEFAULT_GRID_COLUMNS, 1, maxGridColumns);

  return { gridColumns, maxGridColumns };
}

export function getPluginGridConfig(strapi: Core.Strapi): PluginGridConfig {
  const raw = strapi.config.get(`plugin::${PLUGIN_ID}`) as ColumnControlPluginConfig | undefined;
  return resolvePluginGridConfig(raw);
}
