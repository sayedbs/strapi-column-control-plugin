import { COLUMN_SPAN_MAX, COMPONENTS } from '../constants';

export { COLUMN_SPAN_MAX };

export type ColumnControlSectionLike = {
  __component?: string;
  columns?: Array<{ column_class?: number | null } | null> | null;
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
  col: { column_class?: number | null; col_md?: number | null } | null | undefined
): number {
  const n = col?.column_class ?? col?.col_md;
  if (typeof n !== 'number' || Number.isNaN(n)) {
    return 6;
  }
  return Math.min(COLUMN_SPAN_MAX, Math.max(1, Math.round(n)));
}

export function sumColumnSpans(
  columns: Array<{ column_class?: number | null } | null> | null | undefined
): number {
  if (!Array.isArray(columns)) {
    return 0;
  }
  return columns.reduce((sum, col) => sum + columnSpanValue(col), 0);
}

export function maxAllowedSpanForIndex(
  columns: Array<{ column_class?: number | null } | null>,
  index: number
): number {
  const others = columns.reduce(
    (sum, col, i) => (i === index ? sum : sum + columnSpanValue(col)),
    0
  );
  return Math.max(1, COLUMN_SPAN_MAX - others);
}

export type ColumnSpanViolation = {
  path: string;
  total: number;
  spans: number[];
};

/** Collect every column-control block where column_class sum exceeds 12. */
export function findColumnSpanViolations(
  data: unknown,
  pathPrefix = ''
): ColumnSpanViolation[] {
  const violations: ColumnSpanViolation[] = [];

  if (!data || typeof data !== 'object') {
    return violations;
  }

  if (Array.isArray(data)) {
    data.forEach((item, index) => {
      const segment = pathPrefix ? `${pathPrefix}.${index}` : String(index);
      violations.push(...findColumnSpanViolations(item, segment));
    });
    return violations;
  }

  const record = data as Record<string, unknown>;

  if (isColumnControlSection(record) && Array.isArray(record.columns)) {
    const spans = record.columns.map((col) => columnSpanValue(col));
    const total = spans.reduce((a, b) => a + b, 0);
    if (total > COLUMN_SPAN_MAX) {
      violations.push({ path: pathPrefix || 'column-control', total, spans });
    }
  }

  for (const [key, child] of Object.entries(record)) {
    if (key.startsWith('__')) {
      continue;
    }
    const childPath = pathPrefix ? `${pathPrefix}.${key}` : key;
    violations.push(...findColumnSpanViolations(child, childPath));
  }

  return violations;
}

export type ColumnSpanClamp = { fieldPath: string; value: number };

/** Clamp column_class values so each column-control row sums to at most 12. */
export function collectColumnSpanClamps(
  data: unknown,
  pathPrefix = ''
): ColumnSpanClamp[] {
  const clamps: ColumnSpanClamp[] = [];

  if (!data || typeof data !== 'object') {
    return clamps;
  }

  if (Array.isArray(data)) {
    data.forEach((item, index) => {
      const segment = pathPrefix ? `${pathPrefix}.${index}` : String(index);
      clamps.push(...collectColumnSpanClamps(item, segment));
    });
    return clamps;
  }

  const record = data as Record<string, unknown>;

  if (isColumnControlSection(record) && Array.isArray(record.columns)) {
    const columns = record.columns;
    let total = sumColumnSpans(columns);

    while (total > COLUMN_SPAN_MAX) {
      let adjusted = false;

      columns.forEach((col, index) => {
        if (!col || typeof col !== 'object') {
          return;
        }
        const current = columnSpanValue(col);
        const maxAllowed = maxAllowedSpanForIndex(columns, index);

        if (current > maxAllowed) {
          const fieldPath = pathPrefix
            ? `${pathPrefix}.columns.${index}.column_class`
            : `columns.${index}.column_class`;
          clamps.push({ fieldPath, value: maxAllowed });
          (col as { column_class: number }).column_class = maxAllowed;
          adjusted = true;
        }
      });

      total = sumColumnSpans(columns);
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
    clamps.push(...collectColumnSpanClamps(child, childPath));
  }

  return clamps;
}

export function formatColumnSpanViolationMessage(violations: ColumnSpanViolation[]): string {
  const first = violations[0];
  if (!first) {
    return `Column widths must total ${COLUMN_SPAN_MAX} or less across each row.`;
  }
  return (
    `Column widths must total ${COLUMN_SPAN_MAX} or less (got ${first.total}: ` +
    `${first.spans.join(' + ')}). Adjust column_class values in the Column control block.`
  );
}
