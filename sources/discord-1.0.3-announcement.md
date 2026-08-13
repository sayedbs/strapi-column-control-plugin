# strapi-column-control 1.0.3

Fixes a Content-Type Builder Save failure where plugin layout components were re-registered after save (`Component ... has already been registered`). Existing schemas are now updated in place.

## Upgrade

```bash
npm install strapi-column-control@latest
```

Or set `"strapi-column-control": "^1.0.3"` in `package.json`, reinstall, and restart Strapi.

## Links

- npm: https://www.npmjs.com/package/strapi-column-control
- PR: https://github.com/BrainStation-23/strapi-column-control/pull/2
- Issue: https://github.com/BrainStation-23/strapi-column-control/issues/1
- Changelog: https://github.com/BrainStation-23/strapi-column-control/blob/master/CHANGELOG.md
