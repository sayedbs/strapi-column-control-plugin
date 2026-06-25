/**
 * Repeatable column accordion title in Content Manager (mainField: admin_label).
 */
export function formatColumnAdminLabel(columnIndex: number, colMd?: number | null): string {
  const n = Math.max(0, columnIndex) + 1;
  const span = Math.min(12, Math.max(1, colMd ?? 6));
  return `Column ${n} · col-md-${span}`;
}

/** Parent Dynamic Zone block title for layout.column-control (mainField: admin_label). */
export function formatColumnControlAdminLabel(columnCount?: number | null): string {
  const n = columnCount ?? 0;
  if (n <= 0) {
    return 'Column control';
  }
  if (n === 1) {
    return 'Column control · 1 column';
  }
  return `Column control · ${n} columns`;
}

const COLUMN_CONTROL_UID_PREFIX = /^plugin::[\w-]+\.layout\.column-control\s*-\s*(.+)$/;

/** Strip Strapi DZ `{uid} - {label}` down to admin_label only. */
export function normalizeColumnControlDzAccordionTitle(text: string): string | null {
  const trimmed = text.trim();
  if (!trimmed) {
    return null;
  }

  const uidMatch = trimmed.match(COLUMN_CONTROL_UID_PREFIX);
  if (uidMatch) {
    return uidMatch[1].trim();
  }

  const duplicateMatch = trimmed.match(/^Column control\s*-\s*(Column control\s*·\s*.+)$/i);
  if (duplicateMatch) {
    return duplicateMatch[1].trim();
  }

  return null;
}

export function isColumnControlComponent(value: unknown): boolean {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const comp = (value as { __component?: unknown }).__component;
  return typeof comp === 'string' && comp.includes('layout.column-control');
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
