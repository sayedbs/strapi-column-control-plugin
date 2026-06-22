import type { GridSpanLimits } from './grid-config';
import { DEFAULT_GRID_LIMITS } from './grid-config';

export const COLUMN_CLASS_FIELD = 'column_class';

/** @deprecated use limits.gridColumns from plugin config */
export const COLUMN_SPAN_MAX = DEFAULT_GRID_LIMITS.gridColumns;

export type ColumnLike = { column_class?: number | null; col_md?: number | null } | null;

export function columnSpanValue(
  col: ColumnLike | undefined,
  limits: GridSpanLimits = DEFAULT_GRID_LIMITS
): number {
  const raw = col?.column_class ?? col?.col_md;
  if (typeof raw !== 'number' || Number.isNaN(raw)) {
    return Math.min(6, limits.gridColumns);
  }
  return Math.min(limits.maxGridColumns, Math.max(1, Math.round(raw)));
}

export function sumColumnSpans(
  columns: Array<ColumnLike> | null | undefined,
  limits: GridSpanLimits = DEFAULT_GRID_LIMITS
): number {
  if (!Array.isArray(columns)) {
    return 0;
  }
  return columns.reduce((sum, col) => sum + columnSpanValue(col, limits), 0);
}

export function maxAllowedSpanForIndex(
  columns: Array<ColumnLike>,
  index: number,
  limits: GridSpanLimits = DEFAULT_GRID_LIMITS
): number {
  const others = columns.reduce(
    (sum, col, i) => (i === index ? sum : sum + columnSpanValue(col, limits)),
    0
  );
  return Math.max(1, limits.gridColumns - others);
}

function isColumnControl(value: unknown): boolean {
  return (
    typeof value === 'object' &&
    value !== null &&
    String((value as { __component?: string }).__component || '').includes(
      'layout.column-control'
    )
  );
}

export function parseColumnClassFieldPath(fieldPath: string): {
  columnsPath: string;
  index: number;
} | null {
  const match = fieldPath.match(/^(.+)\.columns\.(\d+)\.column_class$/);
  if (!match) {
    return null;
  }
  return { columnsPath: match[1], index: parseInt(match[2], 10) };
}

export function columnSpanFromFieldValue(
  value: unknown,
  limits: GridSpanLimits = DEFAULT_GRID_LIMITS
): number {
  if (typeof value === 'number') {
    return columnSpanValue({ column_class: value }, limits);
  }
  return columnSpanValue(value as ColumnLike | undefined, limits);
}

export function columnSpanAtPath(
  values: unknown,
  fieldPath: string,
  limits: GridSpanLimits = DEFAULT_GRID_LIMITS
): number {
  return columnSpanFromFieldValue(getIn(values, fieldPath), limits);
}

export function getIn(obj: unknown, path: string): unknown {
  const parts = path.split('.');
  let cur: unknown = obj;
  for (const part of parts) {
    if (cur == null || typeof cur !== 'object') {
      return undefined;
    }
    const key = /^\d+$/.test(part) ? parseInt(part, 10) : part;
    cur = (cur as Record<string | number, unknown>)[key];
  }
  return cur;
}

export function findChangedColumnClassPath(
  prev: unknown,
  next: unknown,
  pathPrefix = ''
): string | null {
  if (pathPrefix.endsWith('.column_class') || pathPrefix === 'column_class') {
    const p = columnSpanFromFieldValue(prev);
    const n = columnSpanFromFieldValue(next);
    return p !== n ? pathPrefix : null;
  }

  if (prev === next) {
    return null;
  }

  if (!next || typeof next !== 'object') {
    return null;
  }

  if (Array.isArray(next)) {
    for (let i = 0; i < next.length; i += 1) {
      const segment = pathPrefix ? `${pathPrefix}.${i}` : String(i);
      const found = findChangedColumnClassPath(
        prev && Array.isArray(prev) ? prev[i] : undefined,
        next[i],
        segment
      );
      if (found) {
        return found;
      }
    }
    return null;
  }

  const nextRecord = next as Record<string, unknown>;
  const prevRecord =
    prev && typeof prev === 'object' && !Array.isArray(prev)
      ? (prev as Record<string, unknown>)
      : {};

  for (const [key, child] of Object.entries(nextRecord)) {
    if (key.startsWith('__')) {
      continue;
    }
    const childPath = pathPrefix ? `${pathPrefix}.${key}` : key;
    const found = findChangedColumnClassPath(prevRecord[key], child, childPath);
    if (found) {
      return found;
    }
  }

  return null;
}

export function maxAllowedForFieldPath(
  values: unknown,
  fieldPath: string,
  limits: GridSpanLimits = DEFAULT_GRID_LIMITS
): number | null {
  const parsed = parseColumnClassFieldPath(fieldPath);
  if (!parsed) {
    return null;
  }
  const columns = getIn(values, parsed.columnsPath);
  if (!Array.isArray(columns)) {
    return null;
  }
  return maxAllowedSpanForIndex(columns, parsed.index, limits);
}

export function findColumnSpanTotals(
  node: unknown,
  limits: GridSpanLimits = DEFAULT_GRID_LIMITS,
  pathPrefix = ''
): Array<{ path: string; total: number; spans: number[] }> {
  const rows: Array<{ path: string; total: number; spans: number[] }> = [];

  if (!node || typeof node !== 'object') {
    return rows;
  }

  if (Array.isArray(node)) {
    node.forEach((item, index) => {
      const segment = pathPrefix ? `${pathPrefix}.${index}` : String(index);
      rows.push(...findColumnSpanTotals(item, limits, segment));
    });
    return rows;
  }

  const record = node as Record<string, unknown>;

  if (isColumnControl(record) && Array.isArray(record.columns)) {
    const columns = record.columns as Array<ColumnLike>;
    rows.push({
      path: pathPrefix || 'column-control',
      total: sumColumnSpans(columns, limits),
      spans: columns.map((c) => columnSpanValue(c, limits)),
    });
  }

  for (const [key, child] of Object.entries(record)) {
    if (key.startsWith('__')) {
      continue;
    }
    const childPath = pathPrefix ? `${pathPrefix}.${key}` : key;
    rows.push(...findColumnSpanTotals(child, limits, childPath));
  }

  return rows;
}
