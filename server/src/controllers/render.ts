import type { Core } from '@strapi/strapi';

export default ({ strapi }: { strapi: Core.Strapi }) => ({
  async map(ctx) {
    const section = ctx.request.body?.section;

    if (!section || typeof section !== 'object') {
      return ctx.badRequest('Request body must include { section: ColumnControlSection }');
    }

    const mapper = strapi.plugin('strapi-column-control').service('mapper');

    if (!mapper.isColumnControl(section)) {
      return ctx.badRequest('section.__component must be layout.column-control');
    }

    const cast = mapper.castSection(section);
    const mapped = mapper.mapColumnControl(cast);
    const configuration = mapper.resolveConfiguration(cast);

    ctx.body = {
      configuration,
      mapped,
      html: mapper.renderColumnControlHtml(cast),
      classes: mapper.mapConfigurationClasses(configuration),
    };
  },
});
