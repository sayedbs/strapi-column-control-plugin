export const COLUMN_SPAN_MAX = 12;

export const COLUMN_CLASS_FIELD = 'column_class';

export type ColumnLike = { column_class?: number | null; col_md?: number | null } | null;

export function columnSpanValue(col: ColumnLike | undefined): number {
  const raw = col?.column_class ?? col?.col_md;
  if (typeof raw !== 'number' || Number.isNaN(raw)) {
    return 6;
  }
  return Math.min(COLUMN_SPAN_MAX, Math.max(1, Math.round(raw)));
}

export function sumColumnSpans(columns: Array<ColumnLike> | null | undefined): number {
  if (!Array.isArray(columns)) {
    return 0;
  }
  return columns.reduce((sum, col) => sum + columnSpanValue(col), 0);
}

export function maxAllowedSpanForIndex(columns: Array<ColumnLike>, index: number): number {
  const others = columns.reduce(
    (sum, col, i) => (i === index ? sum : sum + columnSpanValue(col)),
    0
  );
  return Math.max(1, COLUMN_SPAN_MAX - others);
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

/** Parse form path like sections.0.columns.1.column_class */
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

/** Span from a column object or a raw integer field value. */
export function columnSpanFromFieldValue(value: unknown): number {
  if (typeof value === 'number') {
    return columnSpanValue({ column_class: value });
  }
  return columnSpanValue(value as ColumnLike | undefined);
}

export function columnSpanAtPath(values: unknown, fieldPath: string): number {
  return columnSpanFromFieldValue(getIn(values, fieldPath));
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

/** First column_class field path that changed between two form snapshots. */
export function findChangedColumnClassPath(
  prev: unknown,
  next: unknown,
  pathPrefix = ''
): string | null {
  if (pathPrefix.endsWith('.column_class') || pathPrefix === 'column_class') {
    const p = columnSpanValue({ column_class: prev as number, col_md: prev as number });
    const n = columnSpanValue({ column_class: next as number, col_md: next as number });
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

/** Max column_class allowed for the column being edited without exceeding 12 total. */
export function maxAllowedForFieldPath(values: unknown, fieldPath: string): number | null {
  const parsed = parseColumnClassFieldPath(fieldPath);
  if (!parsed) {
    return null;
  }
  const columns = getIn(values, parsed.columnsPath);
  if (!Array.isArray(columns)) {
    return null;
  }
  return maxAllowedSpanForIndex(columns, parsed.index);
}

export function findColumnSpanTotals(
  node: unknown,
  pathPrefix = ''
): Array<{ path: string; total: number; spans: number[] }> {
  const rows: Array<{ path: string; total: number; spans: number[] }> = [];

  if (!node || typeof node !== 'object') {
    return rows;
  }

  if (Array.isArray(node)) {
    node.forEach((item, index) => {
      const segment = pathPrefix ? `${pathPrefix}.${index}` : String(index);
      rows.push(...findColumnSpanTotals(item, segment));
    });
    return rows;
  }

  const record = node as Record<string, unknown>;

  if (isColumnControl(record) && Array.isArray(record.columns)) {
    const columns = record.columns as Array<ColumnLike>;
    rows.push({
      path: pathPrefix || 'column-control',
      total: sumColumnSpans(columns),
      spans: columns.map((c) => columnSpanValue(c)),
    });
  }

  for (const [key, child] of Object.entries(record)) {
    if (key.startsWith('__')) {
      continue;
    }
    const childPath = pathPrefix ? `${pathPrefix}.${key}` : key;
    rows.push(...findColumnSpanTotals(child, childPath));
  }

  return rows;
}
