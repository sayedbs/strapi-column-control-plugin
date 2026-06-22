import { describe, expect, it } from 'vitest';

import { COMPONENTS } from '../../constants';
import {
  mapColumnControl,
  mapConfigurationClasses,
  normalizeContainerPadding,
  normalizeGutter,
  renderColumnControlHtml,
  resolveColumnOrderClasses,
  resolveConfiguration,
} from '../bootstrap-layout-mapper';

const baseSection = {
  __component: COMPONENTS.columnControl,
  configuration: {
    container_width: 'default' as const,
    container_padding: 'default' as const,
    gutter: 'default' as const,
    reverse_on_mobile: false,
  },
  columns: [
    { column_class: 6, blocks: [{ __component: 'atoms.button', button_text: 'Go' }] },
    { column_class: 6, blocks: [] },
  ],
};

describe('bootstrap-layout-mapper', () => {
  it('resolveConfiguration prefers nested configuration object', () => {
    expect(resolveConfiguration(baseSection).container_width).toBe('default');
    expect(
      resolveConfiguration({
        __component: COMPONENTS.columnControl,
        container_width: 'fluid',
        no_padding: true,
      }).container_width
    ).toBe('fluid');
  });

  it('normalizeContainerPadding handles legacy flags', () => {
    expect(normalizeContainerPadding({ no_padding: true })).toBe('no_padding');
    expect(normalizeContainerPadding({ container_padding: 'remove' } as never)).toBe('no_padding');
    expect(normalizeContainerPadding({})).toBe('default');
  });

  it('normalizeGutter handles legacy flags', () => {
    expect(normalizeGutter({ no_gutter: true })).toBe('no_gutter');
    expect(normalizeGutter({ gutter: 'g-0' } as never)).toBe('no_gutter');
    expect(normalizeGutter({})).toBe('default');
  });

  it('mapConfigurationClasses returns Bootstrap classes', () => {
    expect(mapConfigurationClasses({ container_width: 'fluid' })).toEqual({
      container: 'container-fluid',
      containerModifiers: '',
      row: 'row',
      rowModifiers: '',
    });
    expect(
      mapConfigurationClasses({ container_padding: 'no_padding', gutter: 'no_gutter' })
    ).toMatchObject({
      containerModifiers: 'px-0',
      rowModifiers: 'g-0',
    });
  });

  it('resolveColumnOrderClasses swaps order for two columns on mobile', () => {
    expect(resolveColumnOrderClasses(0, 2, true)).toBe('order-2 order-md-1');
    expect(resolveColumnOrderClasses(1, 2, true)).toBe('order-1 order-md-2');
    expect(resolveColumnOrderClasses(0, 2, false)).toBe('');
  });

  it('mapColumnControl maps spans and blocks', () => {
    const mapped = mapColumnControl(baseSection);
    expect(mapped.containerClass).toBe('container');
    expect(mapped.columns).toHaveLength(2);
    expect(mapped.columns[0].className).toContain('col-md-6');
    expect(mapped.columns[0].blocks).toHaveLength(1);
  });

  it('renderColumnControlHtml produces container/row/column markup', () => {
    const html = renderColumnControlHtml(baseSection);
    expect(html).toContain('class="container"');
    expect(html).toContain('class="row"');
    expect(html).toContain('col-md-6');
    expect(html).toContain('btn btn-primary');
  });
});
