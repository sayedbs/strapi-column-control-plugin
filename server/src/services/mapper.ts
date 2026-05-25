import {
  mapColumnControl,
  renderColumnControlHtml,
  type ColumnControlSection,
} from '../utils/bootstrap-layout-mapper';

export default () => ({
  mapColumnControl,
  renderColumnControlHtml,
  isColumnControl(section: { __component?: string }) {
    return (
      typeof section?.__component === 'string' &&
      section.__component.endsWith('layout.column-control')
    );
  },
  castSection(section: unknown): ColumnControlSection {
    return section as ColumnControlSection;
  },
});
