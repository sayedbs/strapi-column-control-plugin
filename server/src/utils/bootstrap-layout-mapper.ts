/**
 * Step 1 MVP — maps plugin column-control JSON to Bootstrap 5 classes.
 */

export type ColumnControlSection = {
  __component: string;
  container_type?: string;
  columns?: ColumnEntry[];
};

export type ColumnEntry = {
  col_md?: number;
  blocks?: ContentBlockEntry[];
};

export type ContentBlockEntry = {
  __component?: string;
  block_kind?: 'text' | 'rich_text';
  title?: string;
  body?: string;
  rich_content?: string;
};

export type MappedColumnControl = {
  containerClass: string;
  rowClass: string;
  columns: { className: string; blocks: ContentBlockEntry[] }[];
};

export function mapColumnControl(section: ColumnControlSection): MappedColumnControl {
  const containerClass = section.container_type ?? 'container';
  const columns = section.columns ?? [];

  return {
    containerClass,
    rowClass: 'row',
    columns: columns.map((col) => ({
      className: `col-md-${col.col_md ?? 6}`,
      blocks: col.blocks ?? [],
    })),
  };
}

export function renderColumnControlHtml(section: ColumnControlSection): string {
  const mapped = mapColumnControl(section);
  const cols = mapped.columns
    .map(
      (col) =>
        `<div class="${col.className}">${col.blocks.map(renderContentBlock).join('')}</div>`
    )
    .join('');

  return `<div class="${mapped.containerClass}"><div class="${mapped.rowClass}">${cols}</div></div>`;
}

function renderContentBlock(block: ContentBlockEntry): string {
  const title = block.title ? `<h3>${escapeHtml(block.title)}</h3>` : '';
  if (block.block_kind === 'rich_text' && block.rich_content) {
    return `<div class="content-block content-block--rich">${title}${block.rich_content}</div>`;
  }
  const body = block.body ? `<p>${escapeHtml(block.body)}</p>` : '';
  return `<div class="content-block content-block--text">${title}${body}</div>`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
