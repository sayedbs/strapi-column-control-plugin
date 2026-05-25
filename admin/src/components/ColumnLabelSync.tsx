import * as React from 'react';
import { useForm } from '@strapi/strapi/admin';

import { formatColumnAdminLabel } from '../utils/column-admin-label';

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
      const colMd = typeof column.col_md === 'number' ? column.col_md : 6;
      const label = formatColumnAdminLabel(index, colMd);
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

/**
 * Keeps repeatable column accordion titles in sync with col_md (no custom field required).
 */
const ColumnLabelSync = () => {
  const values = useForm('ColumnLabelSync', (state) => state.values);
  const onChange = useForm('ColumnLabelSync', (state) => state.onChange);
  const pending = React.useRef('');

  React.useEffect(() => {
    const updates: LabelUpdate[] = [];
    collectColumnLabelUpdates(values, '', updates);

    const signature = JSON.stringify(updates);
    if (!updates.length || signature === pending.current) {
      return;
    }

    pending.current = signature;

    for (const { name, value } of updates) {
      onChange({
        target: { name, value, type: 'string' },
      } as React.ChangeEvent<HTMLInputElement>);
    }
  }, [values, onChange]);

  return null;
};

export default ColumnLabelSync;
