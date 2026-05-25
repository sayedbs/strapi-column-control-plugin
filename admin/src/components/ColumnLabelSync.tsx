import * as React from 'react';
import { useForm, useNotification } from '@strapi/strapi/admin';

import { formatColumnAdminLabel } from '../utils/column-admin-label';
import {
  COLUMN_SPAN_MAX,
  columnSpanValue,
  findChangedColumnClassPath,
  columnSpanAtPath,
  getIn,
  maxAllowedForFieldPath,
  parseColumnClassFieldPath,
  sumColumnSpans,
  type ColumnLike,
} from '../utils/column-span';

type LabelUpdate = { name: string; value: string };

function collectColumnLabelUpdates(
  node: unknown,
  pathPrefix: string,
  out: LabelUpdate[]
): void {
  if (!node || typeof node !== 'object') {
    return;
  }

  if (Array.isArray(node)) {
    node.forEach((item, index) => {
      const segment = pathPrefix ? `${pathPrefix}.${index}` : String(index);
      collectColumnLabelUpdates(item, segment, out);
    });
    return;
  }

  const record = node as Record<string, unknown>;

  if (Array.isArray(record.columns)) {
    record.columns.forEach((col, index) => {
      if (!col || typeof col !== 'object') {
        return;
      }
      const column = col as Record<string, unknown>;
      const span = columnSpanValue(column as { column_class?: number; col_md?: number });
      const label = formatColumnAdminLabel(index, span);
      const name = pathPrefix
        ? `${pathPrefix}.columns.${index}.admin_label`
        : `columns.${index}.admin_label`;

      if (column.admin_label !== label) {
        out.push({ name, value: label });
      }
    });
  }

  for (const [key, child] of Object.entries(record)) {
    if (key === 'columns' || key.startsWith('__')) {
      continue;
    }
    const childPath = pathPrefix ? `${pathPrefix}.${key}` : key;
    collectColumnLabelUpdates(child, childPath, out);
  }
}

function spanLimitMessage(fieldPath: string, values: unknown, maxAllowed: number): string {
  const parsed = parseColumnClassFieldPath(fieldPath);
  if (!parsed) {
    return `Maximum for this column is ${maxAllowed} (row total cannot exceed ${COLUMN_SPAN_MAX}).`;
  }
  const columns = getIn(values, parsed.columnsPath) as ColumnLike[] | undefined;
  if (!Array.isArray(columns)) {
    return `Maximum for this column is ${maxAllowed}.`;
  }
  const others = sumColumnSpans(columns) - columnSpanAtPath(values, fieldPath);
  const columnNumber = parsed.index + 1;
  return (
    `Column ${columnNumber}: other columns use ${others} of ${COLUMN_SPAN_MAX}. ` +
    `Maximum here is ${maxAllowed} (12 − ${others} = ${maxAllowed}).`
  );
}

/**
 * Syncs column accordion titles and column_class limits (toaster only, no sidebar UI).
 */
const ColumnLabelSync = () => {
  const values = useForm('ColumnLabelSync', (state) => state.values);
  const onChange = useForm('ColumnLabelSync', (state) => state.onChange);
  const { toggleNotification } = useNotification();
  const prevValues = React.useRef<unknown>(null);
  const labelPending = React.useRef('');

  React.useEffect(() => {
    const changedPath = findChangedColumnClassPath(prevValues.current, values);

    if (changedPath) {
      const maxAllowed = maxAllowedForFieldPath(values, changedPath);
      const current = columnSpanAtPath(values, changedPath);

      if (typeof maxAllowed === 'number' && current > maxAllowed) {
        onChange({
          target: { name: changedPath, value: maxAllowed, type: 'integer' },
        } as unknown as Parameters<typeof onChange>[0]);
        toggleNotification({
          type: 'warning',
          message: spanLimitMessage(changedPath, values, maxAllowed),
        });
        prevValues.current = values;
        return;
      }
    }

    const updates: LabelUpdate[] = [];
    collectColumnLabelUpdates(values, '', updates);
    const labelSignature = JSON.stringify(updates);

    if (updates.length && labelSignature !== labelPending.current) {
      labelPending.current = labelSignature;
      for (const { name, value } of updates) {
        onChange({
          target: { name, value, type: 'string' },
        } as unknown as Parameters<typeof onChange>[0]);
      }
    }

    prevValues.current = values;
  }, [values, onChange, toggleNotification]);

  return null;
};

export default ColumnLabelSync;
