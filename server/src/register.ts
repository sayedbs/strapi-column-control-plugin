import type { Core } from '@strapi/strapi';

import { PLUGIN_ID } from './constants';
import { registerContentTypeBuilderPatch } from './utils/register-content-type-builder-patch';
import { getPluginGridConfig } from './utils/plugin-grid-config';
import { registerPluginComponents } from './utils/register-plugin-components';

const register = ({ strapi }: { strapi: Core.Strapi }) => {
  registerContentTypeBuilderPatch(strapi);
  registerPluginComponents(strapi);
  const grid = getPluginGridConfig(strapi);
  strapi.log.info(
    `[${PLUGIN_ID}] Plugin registered (gridColumns: ${grid.gridColumns}, maxGridColumns: ${grid.maxGridColumns})`
  );
};

export default register;
