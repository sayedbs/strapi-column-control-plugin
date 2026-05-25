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
    config: {
      // Optional: extra UIDs allowed inside each column’s blocks zone.
      // Host DZ siblings (e.g. atoms.button) are auto-discovered on boot.
      columnBlocks: ['atoms.button', 'atoms.headline-text'],
    },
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

Inside each column, **`blocks`** is a dynamic zone. Allowed components match your page/article zone (except column-control), plus any `columnBlocks` in plugin config.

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

## Column control fields

| Field | Values |
| --- | --- |
| `configuration` | Single **Configuration** group (first in the editor) |
| `configuration.container_width` | `default` → `container`, `fluid` → `container-fluid` |
| `configuration.container_padding` | `default` / `no_padding` (`px-0`) |
| `configuration.gutter` | `default` / `no_gutter` (`g-0`) |
| `configuration.reverse_on_mobile` | `true` → swap column order on mobile (e.g. image above text) |
| `columns` | Repeatable columns; row title `admin_label` (e.g. `Column 2 · col-md-6`) |
| `columns.column_class` | Integer 1–12 (Bootstrap `col-md-{n}`) — **row total must be ≤ 12**; only the column you edit is auto-capped; save rejected if over limit |
| `columns.admin_label` | Private — CM accordion title (auto) |

## REST `populate=*`

The plugin registers document middleware so `?populate=*` (and `populate=deep`) returns **fully nested** dynamic zones, including `column-control` → `columns` → `blocks`. Without this, Strapi 5 only returns shallow component fields.

## Mapper service

```ts
const mapper = strapi.plugin('strapi-column-control').service('mapper');

const config = mapper.resolveConfiguration(section);
const classes = mapper.mapConfigurationClasses(config);
// classes.containerModifiers → px-0 | ''
// classes.rowModifiers → g-0 | ''

const mapped = mapper.mapColumnControl(section);
const html = mapper.renderColumnControlHtml(section);

const { valid, violations, message } = mapper.validateColumnSpans(page.sections);
```

### Content API (public)

`POST /api/strapi-column-control/map` — body `{ "section": { "__component": "plugin::…layout.column-control", … } }`

Returns `{ configuration, mapped, classes, html }`. Used by the demo preview page; no auth required (`auth: false`).

On boot, the plugin migrates legacy `no_padding` / `no_gutter` booleans to `container_padding` / `gutter` enums.

## Develop

```bash
npm install
npm run build
npm run watch:link   # link into consumer app while developing
```

## Demo

See [`../projects/strapi-plugin-test-demo`](../projects/strapi-plugin-test-demo).
