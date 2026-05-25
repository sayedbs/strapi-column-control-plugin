import type { Core } from '@strapi/strapi';

import { PLUGIN_ID } from './constants';
import { registerPluginComponents } from './utils/register-plugin-components';

const register = ({ strapi }: { strapi: Core.Strapi }) => {
  registerPluginComponents(strapi);
  strapi.log.info(`[${PLUGIN_ID}] Plugin registered`);
};

export default register;
