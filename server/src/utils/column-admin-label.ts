/**
 * Repeatable column accordion title in Content Manager (mainField: admin_label).
 */
export function formatColumnAdminLabel(columnIndex: number, colMd?: number | null): string {
  const n = Math.max(0, columnIndex) + 1;
  const span = Math.min(12, Math.max(1, colMd ?? 6));
  return `Column ${n} · col-md-${span}`;
}

export function columnIndexFromFieldPath(fieldPath: string): number {
  const parts = fieldPath.split('.');
  const i = parts.indexOf('columns');
  if (i === -1 || parts[i + 1] === undefined) {
    return 0;
  }
  const idx = parseInt(parts[i + 1], 10);
  return Number.isFinite(idx) ? idx : 0;
}

export function adminLabelFieldPath(columnClassFieldPath: string): string {
  return columnClassFieldPath.replace(/\.column_class$/, '.admin_label');
}
