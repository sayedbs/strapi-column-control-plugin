# Changelog

All notable changes to **Strapi Column Control** (`strapi-column-control`) are documented here.

## [1.0.4] — 2026-08-13

### Upgrade

```bash
npm install strapi-column-control@latest
```

Or set the version in `package.json`, then reinstall:

```json
"strapi-column-control": "^1.0.4"
```

**Documentation only.** No runtime or schema changes. Restart Strapi after upgrading if you already have the plugin installed.

### Documentation

- Repository ownership links now point to [BrainStation-23/strapi-column-control](https://github.com/BrainStation-23/strapi-column-control).
- README rewritten for install-first reading; consumer config examples no longer list `maxGridColumns`.
- Frontends may map `column_class` with any CSS library, framework, or custom grid — not Bootstrap only.
- Added MIT `LICENSE` and Strapi 5 / Node compatibility notes.

---

## [1.0.3] — 2026-07-21

### Upgrade

```bash
npm install strapi-column-control@latest
```

Or set the version in `package.json`, then reinstall:

```json
"strapi-column-control": "^1.0.3"
```

**No other changes are required.** Restart Strapi after upgrading.

### Fixed

- **Content-Type Builder Save 500** ([#1](https://github.com/BrainStation-23/strapi-column-control/issues/1)) — Saving schemas no longer crashes with `Component ... has already been registered`. After CTB Save, column `blocks` allow-list sync updates existing plugin layout schemas in place instead of calling `components.set()` again.

---

## [1.0.2] — 2026-06-25

### Upgrade

Update the plugin in your Strapi app, then restart Strapi:

```bash
npm install strapi-column-control@1.0.2
```

Or set the version in `package.json`:

```json
"strapi-column-control": "1.0.2"
```

**No other changes are required.** You do not need to edit `config/plugins.ts`, content-type schemas, frontend code, or existing entries. No data migration.

---

### Fixed

- **Column control title in Dynamic Zones** — Accordion shows `Column control · N columns` (no component UID prefix). Layout icon and typography match other dynamic zone blocks. Admin-only; API JSON unchanged.

- **Content Manager patch** — `postinstall` patches Strapi’s Dynamic Zone component so plugin UIDs resolve display names and icons correctly.

### Improved

- **Search and discoverability** — Updated npm package description, keywords, and README so the plugin is easier to find when searching for “Strapi Column Control” or `strapi-column-control`. No runtime impact on your Strapi app.

### Documentation

- Added `llms.txt` and README guidance for AI tools and developers.

---

## [1.0.1] — 2026-06-22

### Improved

- Repository metadata on npm (`homepage`, `repository`, `bugs`).
- README install instructions simplified for production use (no local `file:` path required).

---

## [1.0.0] — 2026-06-22

### Added

- Initial public release on npm.
- Grid layout for Strapi 5 Dynamic Zones: container, row, columns, and nested `blocks` dynamic zone. Frontends may use any CSS library, framework, or custom grid.
- Mapper service, grid span validation, Content-Type Builder patch, and deep populate for nested dynamic zones.
