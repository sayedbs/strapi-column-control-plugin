import { describe, expect, it } from 'vitest';

import { COMPONENTS } from '../../constants';
import {
  columnSpanValue,
  collectColumnSpanClamps,
  findColumnSpanViolations,
  formatColumnSpanViolationMessage,
  isColumnControlSection,
  maxAllowedSpanForIndex,
  sumColumnSpans,
} from '../column-span';

const limits12 = { gridColumns: 12, maxGridColumns: 24 };

describe('column-span', () => {
  it('detects column-control sections by __component', () => {
    expect(
      isColumnControlSection({
        __component: COMPONENTS.columnControl,
        columns: [],
      })
    ).toBe(true);
    expect(isColumnControlSection({ __component: 'atoms.button' })).toBe(false);
  });

  it('columnSpanValue clamps and defaults', () => {
    expect(columnSpanValue({ column_class: 6 }, limits12)).toBe(6);
    expect(columnSpanValue({ col_md: 8 }, limits12)).toBe(8);
    expect(columnSpanValue({}, limits12)).toBe(6);
    expect(columnSpanValue({ column_class: 99 }, limits12)).toBe(24);
    expect(columnSpanValue({ column_class: 0 }, limits12)).toBe(1);
  });

  it('sumColumnSpans totals column_class values', () => {
    expect(sumColumnSpans([{ column_class: 6 }, { column_class: 6 }], limits12)).toBe(12);
    expect(sumColumnSpans(null, limits12)).toBe(0);
  });

  it('maxAllowedSpanForIndex respects row budget', () => {
    const columns = [{ column_class: 8 }, { column_class: 4 }];
    expect(maxAllowedSpanForIndex(columns, 0, limits12)).toBe(8);
    expect(maxAllowedSpanForIndex(columns, 1, limits12)).toBe(4);
  });

  it('findColumnSpanViolations flags rows over gridColumns', () => {
    const data = {
      dynamic_zone: [
        {
          __component: COMPONENTS.columnControl,
          columns: [{ column_class: 7 }, { column_class: 7 }],
        },
      ],
    };
    const violations = findColumnSpanViolations(data, limits12);
    expect(violations).toHaveLength(1);
    expect(violations[0].total).toBe(14);
    expect(violations[0].spans).toEqual([7, 7]);
  });

  it('findColumnSpanViolations passes valid row', () => {
    const data = {
      __component: COMPONENTS.columnControl,
      columns: [{ column_class: 6 }, { column_class: 6 }],
    };
    expect(findColumnSpanViolations(data, limits12)).toHaveLength(0);
  });

  it('formatColumnSpanViolationMessage includes totals', () => {
    const msg = formatColumnSpanViolationMessage(
      [{ path: 'dz.0', total: 14, spans: [7, 7], gridColumns: 12 }],
      limits12
    );
    expect(msg).toContain('12');
    expect(msg).toContain('7 + 7');
  });

  it('collectColumnSpanClamps suggests reductions when over budget', () => {
    const section = {
      __component: COMPONENTS.columnControl,
      columns: [{ column_class: 8 }, { column_class: 8 }],
    };
    const clamps = collectColumnSpanClamps(section, limits12);
    expect(clamps.length).toBeGreaterThan(0);
    expect(section.columns[0].column_class).toBeLessThanOrEqual(8);
    expect(sumColumnSpans(section.columns, limits12)).toBeLessThanOrEqual(12);
  });
});
