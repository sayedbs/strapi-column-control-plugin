import * as React from 'react';
import { getFetchClient } from '@strapi/strapi/admin';

import { DEFAULT_GRID_LIMITS, type GridSpanLimits } from '../utils/grid-config';

export function usePluginGridConfig() {
  const [limits, setLimits] = React.useState<GridSpanLimits>(DEFAULT_GRID_LIMITS);

  React.useEffect(() => {
    let cancelled = false;

    getFetchClient()
      .get('/strapi-column-control/grid-config')
      .then(({ data }) => {
        if (cancelled || !data || typeof data !== 'object') {
          return;
        }
        const record = data as Record<string, unknown>;
        const gridColumns =
          typeof record.gridColumns === 'number' ? record.gridColumns : DEFAULT_GRID_LIMITS.gridColumns;
        const maxGridColumns =
          typeof record.maxGridColumns === 'number'
            ? record.maxGridColumns
            : DEFAULT_GRID_LIMITS.maxGridColumns;
        setLimits({
          gridColumns: Math.min(maxGridColumns, Math.max(1, Math.round(gridColumns))),
          maxGridColumns: Math.max(1, Math.round(maxGridColumns)),
        });
      })
      .catch(() => {
        setLimits(DEFAULT_GRID_LIMITS);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return limits;
}
