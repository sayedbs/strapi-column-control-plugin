# strapi-column-control

Strapi 5 plugin: Bootstrap 5 **container → row → columns** layout components for Dynamic Zones.

## Install in a Strapi app

```bash
# from your Strapi project root
npm install ../path/to/strapi-column-control
# or: "strapi-column-control": "file:../../strapi-column-control"
```

**`config/plugins.ts`:**

```ts
export default {
  'strapi-column-control': {
    enabled: true,
    resolve: './node_modules/strapi-column-control',
  },
};
```

Build the plugin before starting Strapi:

```bash
cd strapi-column-control && npm install && npm run build
```

## Component UIDs (use in Dynamic Zone)

| UID |
| --- |
| `plugin::strapi-column-control.layout.column-control` |
| `plugin::strapi-column-control.layout.column` |
| `plugin::strapi-column-control.blocks.content-block` |

**Example — Page `sections` field:**

```json
{
  "sections": {
    "type": "dynamiczone",
    "components": [
      "plugin::strapi-column-control.layout.column-control",
      "atoms.button"
    ]
  }
}
```

## Mapper service

```ts
const mapper = strapi.plugin('strapi-column-control').service('mapper');
const html = mapper.renderColumnControlHtml(section);
```

## Develop

```bash
npm install
npm run build
npm run watch:link   # link into consumer app while developing
```

## Demo

See [`../projects/strapi-plugin-test-demo`](../projects/strapi-plugin-test-demo).
