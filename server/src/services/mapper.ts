import type { Core } from '@strapi/strapi';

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
import { getPluginGridConfig } from '../utils/plugin-grid-config';

export default ({ strapi }: { strapi: Core.Strapi }) => ({
  mapColumnControl,
  mapConfigurationClasses,
  renderColumnControlHtml,
  resolveConfiguration,
  resolveContainerClass,
  resolveContainerModifierClasses,
  resolveRowModifierClasses,
  normalizeContainerPadding,
  normalizeGutter,
  getGridConfig() {
    return getPluginGridConfig(strapi);
  },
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
    const limits = getPluginGridConfig(strapi);
    const violations = findColumnSpanViolations(data, limits);
    return {
      valid: violations.length === 0,
      violations,
      gridColumns: limits.gridColumns,
      message:
        violations.length > 0 ? formatColumnSpanViolationMessage(violations, limits) : undefined,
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
