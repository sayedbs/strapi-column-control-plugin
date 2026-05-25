/**
 * Step 1 MVP — maps plugin column-control JSON to Bootstrap 5 classes.
 */

export type DynamicZoneBlock = {
  __component?: string;
  [key: string]: unknown;
};

export type ContainerPaddingMode = 'default' | 'no_padding';
export type GutterMode = 'default' | 'no_gutter';

export type ColumnControlConfiguration = {
  container_width?: 'default' | 'fluid';
  container_padding?: ContainerPaddingMode;
  gutter?: GutterMode;
  /** When true, column 2 appears above column 1 below md (Bootstrap order utilities). */
  reverse_on_mobile?: boolean;
  /** @deprecated use container_padding */
  no_padding?: boolean;
  /** @deprecated use gutter */
  no_gutter?: boolean;
};

export type ColumnControlSection = {
  __component: string;
  configuration?: ColumnControlConfiguration;
  /** @deprecated use configuration.container_width */
  container_type?: string;
  /** @deprecated use configuration.container_width */
  container_width?: 'default' | 'fluid';
  /** @deprecated use configuration.container_padding */
  no_padding?: boolean;
  /** @deprecated use configuration.gutter */
  no_gutter?: boolean;
  columns?: ColumnEntry[];
};

export type ColumnEntry = {
  column_class?: number;
  /** @deprecated use column_class — read during migration only */
  col_md?: number;
  blocks?: DynamicZoneBlock[];
};

export type MappedColumnControl = {
  containerClass: string;
  containerModifierClasses: string;
  rowClass: string;
  rowModifierClasses: string;
  columns: { className: string; blocks: DynamicZoneBlock[] }[];
};

/** Legacy enum values from earlier plugin versions (API / DB). */
function readLegacyEnum(value: string | undefined): string | undefined {
  return value;
}

export function normalizeContainerPadding(
  config: ColumnControlConfiguration
): ContainerPaddingMode {
  const value = readLegacyEnum(config.container_padding);
  if (value === 'no_padding' || value === 'remove') {
    return 'no_padding';
  }
  if (value === 'keep_mobile') {
    return 'default';
  }
  if (config.no_padding === true) {
    return 'no_padding';
  }
  return 'default';
}

export function normalizeGutter(config: ColumnControlConfiguration): GutterMode {
  const value = readLegacyEnum(config.gutter);
  if (value === 'no_gutter' || value === 'remove' || value === 'g-0') {
    return 'no_gutter';
  }
  if (value === 'keep_mobile') {
    return 'default';
  }
  if (config.no_gutter === true) {
    return 'no_gutter';
  }
  return 'default';
}

export function resolveConfiguration(
  section: ColumnControlSection
): ColumnControlConfiguration {
  if (section.configuration) {
    return section.configuration;
  }
  return {
    container_width:
      (section.container_width as ColumnControlConfiguration['container_width']) ??
      (section.container_type === 'container-fluid' ? 'fluid' : 'default'),
    container_padding: section.no_padding ? 'no_padding' : 'default',
    gutter: section.no_gutter ? 'no_gutter' : 'default',
    no_padding: section.no_padding,
    no_gutter: section.no_gutter,
  };
}

export function resolveContainerClass(config: ColumnControlConfiguration): string {
  const width = config.container_width;
  if (width === 'fluid') {
    return 'container-fluid';
  }
  return 'container';
}

export function resolveContainerModifierClasses(
  config: ColumnControlConfiguration
): string {
  return normalizeContainerPadding(config) === 'no_padding' ? 'px-0' : '';
}

export function resolveRowModifierClasses(
  config: ColumnControlConfiguration
): string {
  return normalizeGutter(config) === 'no_gutter' ? 'g-0' : '';
}

/**
 * Mobile-first reverse: e.g. 2 cols → first gets `order-2 order-md-1`, second `order-1 order-md-2`.
 * Bootstrap order scale is 1–5; supports up to 5 columns (typical text + image = 2).
 */
export function resolveColumnOrderClasses(
  columnIndex: number,
  columnCount: number,
  reverseOnMobile: boolean
): string {
  if (!reverseOnMobile || columnCount < 2) {
    return '';
  }

  const mobileOrder = columnCount - columnIndex;
  const desktopOrder = columnIndex + 1;

  if (mobileOrder < 1 || mobileOrder > 5 || desktopOrder < 1 || desktopOrder > 5) {
    if (columnCount === 2) {
      return columnIndex === 0 ? 'order-2 order-md-1' : 'order-1 order-md-2';
    }
    return '';
  }

  return `order-${mobileOrder} order-md-${desktopOrder}`;
}

export function resolveColumnClassName(
  col: ColumnEntry,
  columnIndex: number,
  columnCount: number,
  config: ColumnControlConfiguration
): string {
  const span = col.column_class ?? col.col_md ?? 6;
  return ['col-md-' + span, resolveColumnOrderClasses(columnIndex, columnCount, !!config.reverse_on_mobile)]
    .filter(Boolean)
    .join(' ');
}

export type MappedConfigurationClasses = {
  container: string;
  containerModifiers: string;
  row: string;
  rowModifiers: string;
};

export function mapConfigurationClasses(
  config: ColumnControlConfiguration
): MappedConfigurationClasses {
  return {
    container: resolveContainerClass(config),
    containerModifiers: resolveContainerModifierClasses(config),
    row: 'row',
    rowModifiers: resolveRowModifierClasses(config),
  };
}

export function mapColumnControl(section: ColumnControlSection): MappedColumnControl {
  const config = resolveConfiguration(section);
  const columns = section.columns ?? [];

  return {
    containerClass: resolveContainerClass(config),
    containerModifierClasses: resolveContainerModifierClasses(config),
    rowClass: 'row',
    rowModifierClasses: resolveRowModifierClasses(config),
    columns: columns.map((col, index) => ({
      className: resolveColumnClassName(col, index, columns.length, config),
      blocks: col.blocks ?? [],
    })),
  };
}

function joinClasses(...parts: string[]): string {
  return parts.filter(Boolean).join(' ');
}

export function renderColumnControlHtml(section: ColumnControlSection): string {
  const mapped = mapColumnControl(section);
  const containerClass = joinClasses(
    mapped.containerClass,
    mapped.containerModifierClasses
  );
  const rowClass = joinClasses(mapped.rowClass, mapped.rowModifierClasses);
  const cols = mapped.columns
    .map(
      (col) =>
        `<div class="${col.className}">${col.blocks.map(renderDynamicZoneBlock).join('')}</div>`
    )
    .join('');

  return `<div class="${containerClass}"><div class="${rowClass}">${cols}</div></div>`;
}

function renderDynamicZoneBlock(block: DynamicZoneBlock): string {
  const uid = String(block.__component ?? '');

  if (uid.endsWith('atoms.button')) {
    const label = escapeHtml(String(block.button_text ?? block.title ?? 'Button'));
    const style = escapeHtml(String(block.style ?? 'primary'));
    return `<div class="mb-2"><button type="button" class="btn btn-${style}">${label}</button></div>`;
  }

  if (uid.endsWith('atoms.headline-text') && Array.isArray(block.editor_text)) {
    const text = blocksEditorToPlainText(block.editor_text as BlocksNode[]);
    return text ? `<div class="mb-2">${escapeHtml(text)}</div>` : '';
  }

  return `<pre class="small mb-2">${escapeHtml(JSON.stringify(block, null, 2))}</pre>`;
}

type BlocksNode = {
  type?: string;
  text?: string;
  children?: BlocksNode[];
};

function blocksEditorToPlainText(nodes: BlocksNode[]): string {
  return nodes
    .map((node) => {
      if (node.type === 'text' && node.text) {
        return node.text;
      }
      if (node.children?.length) {
        return blocksEditorToPlainText(node.children);
      }
      return '';
    })
    .filter(Boolean)
    .join(' ');
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
