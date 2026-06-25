import * as React from 'react';
import { useForm, useNotification } from '@strapi/strapi/admin';

import { usePluginGridConfig } from '../hooks/usePluginGridConfig';
import {
  formatColumnAdminLabel,
  formatColumnControlAdminLabel,
  isColumnControlComponent,
} from '../utils/column-admin-label';
import {
  columnSpanValue,
  findChangedColumnClassPath,
  columnSpanAtPath,
  getIn,
  maxAllowedForFieldPath,
  parseColumnClassFieldPath,
  sumColumnSpans,
  type ColumnLike,
} from '../utils/column-span';
import type { GridSpanLimits } from '../utils/grid-config';

type LabelUpdate = { name: string; value: string };

function collectColumnLabelUpdates(
  node: unknown,
  pathPrefix: string,
  limits: GridSpanLimits,
  out: LabelUpdate[]
): void {
  if (!node || typeof node !== 'object') {
    return;
  }

  if (Array.isArray(node)) {
    node.forEach((item, index) => {
      const segment = pathPrefix ? `${pathPrefix}.${index}` : String(index);
      collectColumnLabelUpdates(item, segment, limits, out);
    });
    return;
  }

  const record = node as Record<string, unknown>;

  if (pathPrefix && isColumnControlComponent(record)) {
    const columnCount = Array.isArray(record.columns) ? record.columns.length : 0;
    const label = formatColumnControlAdminLabel(columnCount);
    const name = `${pathPrefix}.admin_label`;

    if (record.admin_label !== label) {
      out.push({ name, value: label });
    }
  }

  if (Array.isArray(record.columns)) {
    record.columns.forEach((col, index) => {
      if (!col || typeof col !== 'object') {
        return;
      }
      const column = col as Record<string, unknown>;
      const span = columnSpanValue(column as ColumnLike, limits);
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
    collectColumnLabelUpdates(child, childPath, limits, out);
  }
}

function spanLimitMessage(
  fieldPath: string,
  values: unknown,
  maxAllowed: number,
  limits: GridSpanLimits
): string {
  const parsed = parseColumnClassFieldPath(fieldPath);
  if (!parsed) {
    return `Maximum for this column is ${maxAllowed} (row total cannot exceed ${limits.gridColumns}).`;
  }
  const columns = getIn(values, parsed.columnsPath) as ColumnLike[] | undefined;
  if (!Array.isArray(columns)) {
    return `Maximum for this column is ${maxAllowed}.`;
  }
  const others = sumColumnSpans(columns, limits) - columnSpanAtPath(values, fieldPath, limits);
  const columnNumber = parsed.index + 1;
  return (
    `Column ${columnNumber}: other columns use ${others} of ${limits.gridColumns}. ` +
    `Maximum here is ${maxAllowed} (${limits.gridColumns} − ${others} = ${maxAllowed}).`
  );
}

/**
 * Syncs column accordion titles and column_class limits (toaster only, no sidebar UI).
 */
const ColumnLabelSync = () => {
  const limits = usePluginGridConfig();
  const values = useForm('ColumnLabelSync', (state) => state.values);
  const onChange = useForm('ColumnLabelSync', (state) => state.onChange);
  const { toggleNotification } = useNotification();
  const prevValues = React.useRef<unknown>(null);
  const labelPending = React.useRef('');

  React.useLayoutEffect(() => {
    const changedPath = findChangedColumnClassPath(prevValues.current, values);

    if (changedPath) {
      const maxAllowed = maxAllowedForFieldPath(values, changedPath, limits);
      const current = columnSpanAtPath(values, changedPath, limits);

      if (typeof maxAllowed === 'number' && current > maxAllowed) {
        onChange({
          target: { name: changedPath, value: maxAllowed, type: 'integer' },
        } as unknown as Parameters<typeof onChange>[0]);
        toggleNotification({
          type: 'warning',
          message: spanLimitMessage(changedPath, values, maxAllowed, limits),
        });
        prevValues.current = values;
        return;
      }
    }

    const updates: LabelUpdate[] = [];
    collectColumnLabelUpdates(values, '', limits, updates);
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
  }, [values, onChange, toggleNotification, limits]);

  return null;
};

export default ColumnLabelSync;
