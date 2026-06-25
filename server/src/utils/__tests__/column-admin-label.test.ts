import { describe, expect, it } from 'vitest';

import {
  adminLabelFieldPath,
  columnIndexFromFieldPath,
  formatColumnAdminLabel,
  formatColumnControlAdminLabel,
  isColumnControlComponent,
  normalizeColumnControlDzAccordionTitle,
} from '../column-admin-label';

describe('column-admin-label', () => {
  it('formatColumnAdminLabel uses 1-based index and span', () => {
    expect(formatColumnAdminLabel(0, 6)).toBe('Column 1 · col-md-6');
    expect(formatColumnAdminLabel(2, 4)).toBe('Column 3 · col-md-4');
    expect(formatColumnAdminLabel(-1, null)).toBe('Column 1 · col-md-6');
  });

  it('columnIndexFromFieldPath parses columns.N paths', () => {
    expect(columnIndexFromFieldPath('sections.0.columns.1.column_class')).toBe(1);
    expect(columnIndexFromFieldPath('dynamic_zone.2.columns.0.blocks')).toBe(0);
    expect(columnIndexFromFieldPath('title')).toBe(0);
  });

  it('adminLabelFieldPath swaps column_class suffix', () => {
    expect(adminLabelFieldPath('columns.0.column_class')).toBe('columns.0.admin_label');
  });

  it('formatColumnControlAdminLabel formats parent DZ block title', () => {
    expect(formatColumnControlAdminLabel(0)).toBe('Column control');
    expect(formatColumnControlAdminLabel(1)).toBe('Column control · 1 column');
    expect(formatColumnControlAdminLabel(2)).toBe('Column control · 2 columns');
  });

  it('isColumnControlComponent detects layout.column-control UID', () => {
    expect(
      isColumnControlComponent({
        __component: 'plugin::strapi-column-control.layout.column-control',
      })
    ).toBe(true);
    expect(isColumnControlComponent({ __component: 'atoms.button' })).toBe(false);
    expect(isColumnControlComponent(null)).toBe(false);
  });

  it('normalizeColumnControlDzAccordionTitle strips UID prefix from DZ accordion text', () => {
    expect(
      normalizeColumnControlDzAccordionTitle(
        'plugin::strapi-column-control.layout.column-control - Column control · 1 column'
      )
    ).toBe('Column control · 1 column');
    expect(
      normalizeColumnControlDzAccordionTitle('Column control - Column control · 2 columns')
    ).toBe('Column control · 2 columns');
    expect(normalizeColumnControlDzAccordionTitle('Column control · 2 columns')).toBeNull();
  });
});
