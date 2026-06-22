import type { Core } from '@strapi/strapi';

import { getPluginGridConfig } from '../utils/plugin-grid-config';

export default ({ strapi }: { strapi: Core.Strapi }) => ({
  gridConfig(ctx) {
    ctx.body = getPluginGridConfig(strapi);
  },
});
