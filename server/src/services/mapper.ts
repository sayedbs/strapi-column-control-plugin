import {
  mapColumnControl,
  mapConfigurationClasses,
  normalizeContainerPadding,
  normalizeGutter,
  renderColumnControlHtml,
  resolveConfiguration,
  resolveContainerClass,
  resolveContainerModifierClasses,
  resolveRowModifierClasses,
  type ColumnControlConfiguration,
  type ColumnControlSection,
  type MappedColumnControl,
} from '../utils/bootstrap-layout-mapper';
import {
  findColumnSpanViolations,
  formatColumnSpanViolationMessage,
} from '../utils/column-span';

export default () => ({
  mapColumnControl,
  mapConfigurationClasses,
  renderColumnControlHtml,
  resolveConfiguration,
  resolveContainerClass,
  resolveContainerModifierClasses,
  resolveRowModifierClasses,
  normalizeContainerPadding,
  normalizeGutter,
  isColumnControl(section: { __component?: string }) {
    return (
      typeof section?.__component === 'string' &&
      section.__component.endsWith('layout.column-control')
    );
  },
  castSection(section: unknown): ColumnControlSection {
    return section as ColumnControlSection;
  },
  validateColumnSpans(data: unknown) {
    const violations = findColumnSpanViolations(data);
    return {
      valid: violations.length === 0,
      violations,
      message:
        violations.length > 0 ? formatColumnSpanViolationMessage(violations) : undefined,
    };
  },
});

export type {
  ColumnControlConfiguration,
  ColumnControlSection,
  MappedColumnControl,
  ContainerPaddingMode,
  GutterMode,
} from '../utils/bootstrap-layout-mapper';
