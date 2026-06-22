import { COMPONENTS, DEFAULT_GRID_COLUMNS } from '../constants';
import type { PluginGridConfig } from './plugin-grid-config';
import { resolvePluginGridConfig } from './plugin-grid-config';

export type GridSpanLimits = PluginGridConfig;

export const DEFAULT_GRID_LIMITS: GridSpanLimits = resolvePluginGridConfig();

/** @deprecated use gridColumns from plugin config */
export const COLUMN_SPAN_MAX = DEFAULT_GRID_COLUMNS;

export type ColumnControlSectionLike = {
  __component?: string;
  columns?: Array<{ column_class?: number | null; col_md?: number | null } | null> | null;
};

export function isColumnControlSection(value: unknown): value is ColumnControlSectionLike {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as ColumnControlSectionLike).__component === 'string' &&
    String((value as ColumnControlSectionLike).__component).includes('layout.column-control')
  );
}

export function columnSpanValue(
  col: { column_class?: number | null; col_md?: number | null } | null | undefined,
  limits: GridSpanLimits = DEFAULT_GRID_LIMITS
): number {
  const n = col?.column_class ?? col?.col_md;
  if (typeof n !== 'number' || Number.isNaN(n)) {
    return Math.min(6, limits.gridColumns);
  }
  return Math.min(limits.maxGridColumns, Math.max(1, Math.round(n)));
}

export function sumColumnSpans(
  columns: Array<{ column_class?: number | null } | null> | null | undefined,
  limits: GridSpanLimits = DEFAULT_GRID_LIMITS
): number {
  if (!Array.isArray(columns)) {
    return 0;
  }
  return columns.reduce((sum, col) => sum + columnSpanValue(col, limits), 0);
}

export function maxAllowedSpanForIndex(
  columns: Array<{ column_class?: number | null } | null>,
  index: number,
  limits: GridSpanLimits = DEFAULT_GRID_LIMITS
): number {
  const others = columns.reduce(
    (sum, col, i) => (i === index ? sum : sum + columnSpanValue(col, limits)),
    0
  );
  return Math.max(1, limits.gridColumns - others);
}

export type ColumnSpanViolation = {
  path: string;
  total: number;
  spans: number[];
  gridColumns: number;
};

export function findColumnSpanViolations(
  data: unknown,
  limits: GridSpanLimits = DEFAULT_GRID_LIMITS,
  pathPrefix = ''
): ColumnSpanViolation[] {
  const violations: ColumnSpanViolation[] = [];

  if (!data || typeof data !== 'object') {
    return violations;
  }

  if (Array.isArray(data)) {
    data.forEach((item, index) => {
      const segment = pathPrefix ? `${pathPrefix}.${index}` : String(index);
      violations.push(...findColumnSpanViolations(item, limits, segment));
    });
    return violations;
  }

  const record = data as Record<string, unknown>;

  if (isColumnControlSection(record) && Array.isArray(record.columns)) {
    const spans = record.columns.map((col) => columnSpanValue(col, limits));
    const total = spans.reduce((a, b) => a + b, 0);
    if (total > limits.gridColumns) {
      violations.push({
        path: pathPrefix || 'column-control',
        total,
        spans,
        gridColumns: limits.gridColumns,
      });
    }
  }

  for (const [key, child] of Object.entries(record)) {
    if (key.startsWith('__')) {
      continue;
    }
    const childPath = pathPrefix ? `${pathPrefix}.${key}` : key;
    violations.push(...findColumnSpanViolations(child, limits, childPath));
  }

  return violations;
}

export type ColumnSpanClamp = { fieldPath: string; value: number };

export function collectColumnSpanClamps(
  data: unknown,
  limits: GridSpanLimits = DEFAULT_GRID_LIMITS,
  pathPrefix = ''
): ColumnSpanClamp[] {
  const clamps: ColumnSpanClamp[] = [];

  if (!data || typeof data !== 'object') {
    return clamps;
  }

  if (Array.isArray(data)) {
    data.forEach((item, index) => {
      const segment = pathPrefix ? `${pathPrefix}.${index}` : String(index);
      clamps.push(...collectColumnSpanClamps(item, limits, segment));
    });
    return clamps;
  }

  const record = data as Record<string, unknown>;

  if (isColumnControlSection(record) && Array.isArray(record.columns)) {
    const columns = record.columns;
    let total = sumColumnSpans(columns, limits);

    while (total > limits.gridColumns) {
      let adjusted = false;

      columns.forEach((col, index) => {
        if (!col || typeof col !== 'object') {
          return;
        }
        const current = columnSpanValue(col, limits);
        const maxAllowed = maxAllowedSpanForIndex(columns, index, limits);

        if (current > maxAllowed) {
          const fieldPath = pathPrefix
            ? `${pathPrefix}.columns.${index}.column_class`
            : `columns.${index}.column_class`;
          clamps.push({ fieldPath, value: maxAllowed });
          (col as { column_class: number }).column_class = maxAllowed;
          adjusted = true;
        }
      });

      total = sumColumnSpans(columns, limits);
      if (!adjusted) {
        break;
      }
    }
  }

  for (const [key, child] of Object.entries(record)) {
    if (key.startsWith('__')) {
      continue;
    }
    const childPath = pathPrefix ? `${pathPrefix}.${key}` : key;
    clamps.push(...collectColumnSpanClamps(child, limits, childPath));
  }

  return clamps;
}

export function formatColumnSpanViolationMessage(
  violations: ColumnSpanViolation[],
  limits: GridSpanLimits = DEFAULT_GRID_LIMITS
): string {
  const first = violations[0];
  if (!first) {
    return `Column widths must total ${limits.gridColumns} or less across each row.`;
  }
  return (
    `Column widths must total ${limits.gridColumns} or less (got ${first.total}: ` +
    `${first.spans.join(' + ')}). Adjust column_class values in the Column control block.`
  );
}

export { COMPONENTS };
