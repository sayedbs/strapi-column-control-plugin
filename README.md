# Strapi Column Control

**npm package:** [`strapi-column-control`](https://www.npmjs.com/package/strapi-column-control) · **Install:** `npm install strapi-column-control`

Also known as: package name `strapi-column-control`, GitHub repo [strapi-column-control-plugin](https://github.com/sayedbs/strapi-column-control-plugin).

Strapi 5 plugin for **Bootstrap grid layouts** in Dynamic Zones. Use **Strapi Column Control** to split a section into a **container → row → columns** layout without changing your existing components.

```text
Article dynamic_zone
 └── Column control          ← layout (container, row, columns)
      ├── Column 1 (col-md-6)
      │    └── blocks[]      ← headline, button, … (multiple components)
      └── Column 2 (col-md-6)
           └── blocks[]      ← any allowed components, stacked in order
```

### Example API JSON

A two-column row. **Each column’s `blocks` array can hold multiple components** — stack a headline, button, and more in one column:

```json
{
  "__component": "plugin::strapi-column-control.layout.column-control",
  "configuration": {
    "container_width": "default",
    "container_padding": "default",
    "gutter": "default",
    "reverse_on_mobile": false
  },
  "columns": [
    {
      "column_class": 6,
      "blocks": [
        {
          "__component": "atoms.headline-text",
          "title": "Welcome",
          "subtitle": "Everything in this column stacks top to bottom"
        },
        {
          "__component": "atoms.button",
          "button_text": "Get started",
          "url": "/signup"
        }
      ]
    },
    {
      "column_class": 6,
      "blocks": [
        {
          "__component": "atoms.headline-text",
          "title": "Features",
          "subtitle": "Use any components allowed on the parent dynamic zone"
        },
        {
          "__component": "atoms.button",
          "button_text": "Learn more",
          "url": "/docs"
        },
        {
          "__component": "components.article-block",
          "body": "Another block from your app — plugins and custom components work the same way."
        }
      ]
    }
  ]
}
```

`blocks` is ordered: your frontend renders items **in array order** inside each column. `column_class` values in one row must add up to **≤ `gridColumns`** (default `12`). Your frontend maps `column_class` to Bootstrap classes (e.g. `6` → `col-md-6`).

## Install

From your Strapi 5 project root:

```bash
npm install strapi-column-control
```

Enable the plugin in `config/plugins.ts`:

```ts
export default {
  'strapi-column-control': {
    enabled: true,
    config: {
      gridColumns: 12,      // max sum of column_class per row (default Bootstrap 12)
      maxGridColumns: 24,   // cap for gridColumns and each column_class value
      // columnBlocks: ['atoms.foo'], // optional — see below
    },
  },
};
```

Restart Strapi. `postinstall` patches Content-Type Builder for dynamic-zone editing in your app.

| Config key | Default | Purpose |
| --- | --- | --- |
| `gridColumns` | `12` | Row span budget — sum of `column_class` in one column-control block must be ≤ this |
| `maxGridColumns` | `24` | Upper bound for `gridColumns` and each column_class integer max |
| `columnBlocks` | _(auto)_ | **Optional.** Extra component UIDs for column `blocks`. Usually omit: add atoms to the parent Dynamic Zone `components` list instead |

## Allowed block types in columns

Add component UIDs to the **parent** dynamic zone (Page `sections`, Article `dynamic_zone`, etc.):

```json
"components": [
  "plugin::strapi-column-control.layout.column-control",
  "atoms.button",
  "atoms.headline-text"
]
```

Restart Strapi — the plugin discovers those UIDs for each column’s `blocks` zone. Editors add/remove **instances** in Content Manager.

### Content-Type Builder

1. Create atoms under **Components** as usual.
2. Open **Article** or **Page** → edit the **dynamic zone** (`dynamic_zone` / `sections`) → use **Add components** → check the new atom → **Finish** in the modal.
3. Click **Save** in the CTB top bar (not only modal **Finish**) and wait for Strapi to restart.

Do **not** edit the plugin **Column** component’s `blocks` zone in CTB — that list is derived from the host dynamic zone above. Removing every block type there triggers a validation error; the UI disables editing plugin layout dynamic zones when possible.

## Component UIDs

| UID |
| --- |
| `plugin::strapi-column-control.layout.column-control` |
| `plugin::strapi-column-control.layout.column` |

## Column control fields (API shape unchanged)

| Field | Values |
| --- | --- |
| `configuration` | Container width, padding, gutter, reverse on mobile |
| `columns` | Repeatable columns |
| `columns.column_class` | Span units 1…`maxGridColumns`; row total ≤ `gridColumns` from plugin config |
| `columns.blocks` | Dynamic zone (allowed types from parent DZ + optional `columnBlocks`) |
| `columns.admin_label` | Private — CM accordion title (auto) |

Example row: `column_class` 5 + 5 + 2 = 12 when `gridColumns: 12`.

## REST `populate=*`

Document middleware upgrades shallow dynamic-zone populate so nested `columns` → `blocks` are returned.

## Mapper service

```ts
const mapper = strapi.plugin('strapi-column-control').service('mapper');

const { gridColumns } = mapper.getGridConfig();
const { valid, violations, message } = mapper.validateColumnSpans(entry.dynamic_zone);

const mapped = mapper.mapColumnControl(section); // host applies CSS from column_class
```

### APIs

| Route | Auth | Returns |
| --- | --- | --- |
| `POST /api/strapi-column-control/map` | public | `{ configuration, mapped, classes, html }` (demo preview) |
| `GET /admin/strapi-column-control/grid-config` | admin | `{ gridColumns, maxGridColumns }` |

## Changelog

See [CHANGELOG.md](./CHANGELOG.md) for release notes. **Upgrading?** Bump `strapi-column-control` in `package.json` and restart Strapi — no migration or project code changes required.

## For AI agents

Machine-readable summary: [llms.txt](./llms.txt) (included in the npm package).

Search terms: **Strapi Column Control**, `strapi-column-control`, Bootstrap grid dynamic zone layout.
