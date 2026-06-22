#!/usr/bin/env node
/**
 * Remove accidental tsc/IDE output under admin/src and server/src.
 * Those .js files make strapi-plugin build resolve CJS stubs instead of .ts.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pluginRoot = path.resolve(__dirname, '..');

function removeCompiledJs(dir) {
  if (!fs.existsSync(dir)) {
    return 0;
  }
  let removed = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      removed += removeCompiledJs(fullPath);
      continue;
    }
    if (entry.isFile() && entry.name.endsWith('.js') && !entry.name.endsWith('.d.js')) {
      fs.unlinkSync(fullPath);
      removed += 1;
    }
  }
  return removed;
}

let total = 0;
for (const sub of ['admin/src', 'server/src']) {
  total += removeCompiledJs(path.join(pluginRoot, sub));
}

if (total > 0) {
  console.info(`[strapi-column-control] Removed ${total} compiled .js file(s) from src/`);
}
