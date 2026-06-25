# Changelog

All notable changes to **Strapi Column Control** (`strapi-column-control`) are documented here.

## [1.0.2] — 2026-06-23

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

- **Column control title in Dynamic Zones** — When you add a Column control block to a dynamic zone (for example, on Article or Page), the block now shows a clear title in Content Manager, such as `Column control` or `Column control · 2 columns`. This is an admin-only improvement; API JSON is unchanged.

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
- Bootstrap grid layout for Strapi 5 Dynamic Zones: container, row, columns, and nested `blocks` dynamic zone.
- Mapper service, grid span validation, Content-Type Builder patch, and deep populate for nested dynamic zones.
