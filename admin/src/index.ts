import type React from 'react';
import { Initializer } from './components/Initializer';
import ColumnLabelSync from './components/ColumnLabelSync';
import ColumnControlDzTitleFix from './components/ColumnControlDzTitleFix';
import { PluginIcon } from './components/PluginIcon';
import { PLUGIN_ID } from './pluginId';
import { registerCtbSafeInputs } from './utils/registerCtbSafeInputs';
import { getTranslation } from './utils/getTranslation';

export default {
  register(app: { registerPlugin: (config: object) => void }) {
    app.registerPlugin({
      id: PLUGIN_ID,
      initializer: Initializer,
      isReady: false,
      name: PLUGIN_ID,
    });
  },

  bootstrap(app: {
    getPlugin: (name: string) => {
      injectComponent?: (
        zone: string,
        area: string,
        config: { name: string; Component: React.ComponentType }
      ) => void;
      apis?: {
        forms?: {
          components: {
            add: (config: { id: string; component: React.ComponentType }) => void;
          };
        };
      };
    } | null;
  }) {
    registerCtbSafeInputs(app);
    const cm = app.getPlugin('content-manager');
    cm?.injectComponent?.('editView', 'right-links', {
      name: 'column-label-sync',
      Component: ColumnLabelSync,
    });
    cm?.injectComponent?.('editView', 'right-links', {
      name: 'column-control-dz-title-fix',
      Component: ColumnControlDzTitleFix,
    });
  },

  async registerTrads({ locales }: { locales: string[] }) {
    return Promise.all(
      locales.map(async (locale) => {
        try {
          const { default: data } = await import(`./translations/${locale}.json`);
          return { data, locale };
        } catch {
          return { data: {}, locale };
        }
      })
    );
  },
};

export { PLUGIN_ID, getTranslation, PluginIcon };
