#!/usr/bin/env node
/**
 * Patches Strapi admin packages (Content-Type Builder + Content Manager Dynamic Zone)
 * for Column control plugin compatibility.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const COLUMN_CONTROL_UID = 'plugin::strapi-column-control.layout.column-control';

function findCtbPackageRoot(startDir) {
  let dir = startDir;
  for (let i = 0; i < 10; i += 1) {
    const candidate = path.join(dir, 'node_modules', '@strapi', 'content-type-builder');
    if (fs.existsSync(candidate)) {
      return candidate;
    }
    const parent = path.dirname(dir);
    if (parent === dir) {
      break;
    }
    dir = parent;
  }
  return null;
}

function findCmPackageRoot(startDir) {
  let dir = startDir;
  for (let i = 0; i < 10; i += 1) {
    const candidate = path.join(dir, 'node_modules', '@strapi', 'content-manager');
    if (fs.existsSync(candidate)) {
      return candidate;
    }
    const parent = path.dirname(dir);
    if (parent === dir) {
      break;
    }
    dir = parent;
  }
  return null;
}

function findStrapiAppRoots() {
  const seen = new Set();
  const roots = [];
  for (const start of [process.cwd(), path.resolve(__dirname, '..')]) {
    let dir = start;
    for (let i = 0; i < 10; i += 1) {
      const nm = path.join(dir, 'node_modules');
      if (fs.existsSync(nm)) {
        const real = fs.realpathSync(nm);
        if (!seen.has(real)) {
          seen.add(real);
          roots.push(dir);
        }
        break;
      }
      const parent = path.dirname(dir);
      if (parent === dir) {
        break;
      }
      dir = parent;
    }
  }
  return roots;
}

function patchFile(filePath, replacements) {
  if (!fs.existsSync(filePath)) {
    return false;
  }
  let source = fs.readFileSync(filePath, 'utf8');
  let changed = false;
  for (const [from, to] of replacements) {
    if (source.includes(from)) {
      source = source.replaceAll(from, to);
      changed = true;
    }
  }
  if (changed) {
    fs.writeFileSync(filePath, source);
  }
  return changed;
}

function collectCtbRoots() {
  const seen = new Set();
  const roots = [];
  for (const appRoot of findStrapiAppRoots()) {
    const root = findCtbPackageRoot(appRoot);
    if (root && !seen.has(root)) {
      seen.add(root);
      roots.push(root);
    }
  }
  return roots;
}

function collectCmRoots() {
  const seen = new Set();
  const roots = [];
  for (const appRoot of findStrapiAppRoots()) {
    const root = findCmPackageRoot(appRoot);
    if (root && !seen.has(root)) {
      seen.add(root);
      roots.push(root);
    }
  }
  return roots;
}

const CM_DZ_MAIN_FIELD_FROM =
  "const { mainField = 'id' } = components[componentUid]?.settings ?? {};";
const CM_DZ_MAIN_FIELD_TO =
  "const { mainField = 'id', displayName: settingsDisplayName, icon: settingsIcon } = components[componentUid]?.settings ?? {};";

const CM_DZ_MEMO_FROM_MJS = `    const { icon, displayName } = React.useMemo(()=>{
        const [category] = componentUid.split('.');
        const { icon, displayName } = (dynamicComponentsByCategory[category] ?? []).find((component)=>component.uid === componentUid) ?? {
            icon: null,
            displayName: null
        };
        return {
            icon,
            displayName: formatMessage({
                id: componentUid,
                defaultMessage: displayName || componentUid
            })
        };
    }, [
        componentUid,
        dynamicComponentsByCategory,
        formatMessage
    ]);`;

const CM_DZ_MEMO_TO_MJS = `    const { icon, displayName } = React.useMemo(()=>{
        const [category] = componentUid.split('.');
        const fromCategory = (dynamicComponentsByCategory[category] ?? []).find((component)=>component.uid === componentUid);
        const fromAnyCategory = fromCategory ?? Object.values(dynamicComponentsByCategory).flat().find((component)=>component.uid === componentUid);
        return {
            icon: fromAnyCategory?.icon ?? settingsIcon ?? null,
            displayName: formatMessage({
                id: componentUid,
                defaultMessage: fromAnyCategory?.displayName ?? settingsDisplayName ?? componentUid
            })
        };
    }, [
        componentUid,
        dynamicComponentsByCategory,
        formatMessage,
        settingsDisplayName,
        settingsIcon
    ]);`;

const CM_DZ_MEMO_FROM_JS = `    const { icon, displayName } = React__namespace.useMemo(()=>{
        const [category] = componentUid.split('.');
        const { icon, displayName } = (dynamicComponentsByCategory[category] ?? []).find((component)=>component.uid === componentUid) ?? {
            icon: null,
            displayName: null
        };
        return {
            icon,
            displayName: formatMessage({
                id: componentUid,
                defaultMessage: displayName || componentUid
            })
        };
    }, [
        componentUid,
        dynamicComponentsByCategory,
        formatMessage
    ]);`;

const CM_DZ_MEMO_TO_JS = `    const { icon, displayName } = React__namespace.useMemo(()=>{
        const [category] = componentUid.split('.');
        const fromCategory = (dynamicComponentsByCategory[category] ?? []).find((component)=>component.uid === componentUid);
        const fromAnyCategory = fromCategory ?? Object.values(dynamicComponentsByCategory).flat().find((component)=>component.uid === componentUid);
        return {
            icon: fromAnyCategory?.icon ?? settingsIcon ?? null,
            displayName: formatMessage({
                id: componentUid,
                defaultMessage: fromAnyCategory?.displayName ?? settingsDisplayName ?? componentUid
            })
        };
    }, [
        componentUid,
        dynamicComponentsByCategory,
        formatMessage,
        settingsDisplayName,
        settingsIcon
    ]);`;

const CM_DZ_TITLE_FROM =
  'const accordionTitle = displayTitle ? `${displayName} ${displayTitle}` : displayName;';
const CM_DZ_TITLE_TO = `const accordionTitle = componentUid === '${COLUMN_CONTROL_UID}' && displayedValue ? displayedValue : displayTitle ? \`\${displayName} \${displayTitle}\` : displayName;`;

const CM_DZ_DRAG_FROM = 'displayedValue: `${displayName} ${displayTitle}`,';
const CM_DZ_DRAG_TO = `displayedValue: componentUid === '${COLUMN_CONTROL_UID}' && displayedValue ? displayedValue : \`\${displayName} \${displayTitle}\`,`;

const CM_DZ_MAIN_FIELD_VITE_FROM =
  'const { mainField = "id" } = ((_a2 = components[componentUid]) == null ? void 0 : _a2.settings) ?? {};';
const CM_DZ_MAIN_FIELD_VITE_TO =
  'const { mainField = "id", displayName: settingsDisplayName, icon: settingsIcon } = ((_a2 = components[componentUid]) == null ? void 0 : _a2.settings) ?? {};';

const CM_DZ_MEMO_FROM_VITE = `    const { icon: icon2, displayName: displayName2 } = (dynamicComponentsByCategory[category] ?? []).find((component) => component.uid === componentUid) ?? {
      icon: null,
      displayName: null
    };
    return {
      icon: icon2,
      displayName: formatMessage({
        id: componentUid,
        defaultMessage: displayName2 || componentUid
      })
    };`;

const CM_DZ_MEMO_TO_VITE = `    const fromCategory = (dynamicComponentsByCategory[category] ?? []).find((component) => component.uid === componentUid);
    const fromAnyCategory = fromCategory ?? Object.values(dynamicComponentsByCategory).flat().find((component) => component.uid === componentUid);
    return {
      icon: (fromAnyCategory == null ? void 0 : fromAnyCategory.icon) ?? settingsIcon ?? null,
      displayName: formatMessage({
        id: componentUid,
        defaultMessage: (fromAnyCategory == null ? void 0 : fromAnyCategory.displayName) ?? settingsDisplayName ?? componentUid
      })
    };`;

const CM_DYNAMIC_REPLACEMENTS = [
  [CM_DZ_MAIN_FIELD_FROM, CM_DZ_MAIN_FIELD_TO],
  [CM_DZ_MEMO_FROM_MJS, CM_DZ_MEMO_TO_MJS],
  [CM_DZ_TITLE_FROM, CM_DZ_TITLE_TO],
  [CM_DZ_DRAG_FROM, CM_DZ_DRAG_TO],
];

const CM_DYNAMIC_REPLACEMENTS_JS = [
  [CM_DZ_MAIN_FIELD_FROM, CM_DZ_MAIN_FIELD_TO],
  [CM_DZ_MEMO_FROM_JS, CM_DZ_MEMO_TO_JS],
  [CM_DZ_TITLE_FROM, CM_DZ_TITLE_TO],
  [CM_DZ_DRAG_FROM, CM_DZ_DRAG_TO],
];

const CM_DYNAMIC_REPLACEMENTS_VITE = [
  [CM_DZ_MAIN_FIELD_VITE_FROM, CM_DZ_MAIN_FIELD_VITE_TO],
  [CM_DZ_MEMO_FROM_VITE, CM_DZ_MEMO_TO_VITE],
  [CM_DZ_TITLE_FROM, CM_DZ_TITLE_TO],
  [CM_DZ_DRAG_FROM, CM_DZ_DRAG_TO],
];

function patchCmDynamicComponent(cmRoot) {
  const dzDir = path.join(
    cmRoot,
    'dist',
    'admin',
    'pages',
    'EditView',
    'components',
    'FormInputs',
    'DynamicZone'
  );
  return [
    patchFile(path.join(dzDir, 'DynamicComponent.mjs'), CM_DYNAMIC_REPLACEMENTS),
    patchFile(path.join(dzDir, 'DynamicComponent.js'), CM_DYNAMIC_REPLACEMENTS_JS),
  ].some(Boolean);
}

function patchViteDynamicComponent(appRoot) {
  const depsDir = path.join(appRoot, 'node_modules', '.strapi', 'vite', 'deps');
  if (!fs.existsSync(depsDir)) {
    return false;
  }

  let patched = false;
  for (const name of fs.readdirSync(depsDir)) {
    if (!name.endsWith('.js') || !name.includes('chunk-')) {
      continue;
    }
    const filePath = path.join(depsDir, name);
    const source = fs.readFileSync(filePath, 'utf8');
    if (!source.includes('DynamicZone/DynamicComponent.mjs')) {
      continue;
    }
    if (patchFile(filePath, CM_DYNAMIC_REPLACEMENTS_VITE)) {
      patched = true;
      console.info(`[strapi-column-control] Patched CM DynamicComponent in Vite bundle ${name}`);
    }
  }
  return patched;
}

const selectComponentsFrom =
  'const { componentsGroupedByCategory, contentTypes } = useDataManager();\n    const dzSchema = findAttribute(contentTypes[targetUid].attributes, dynamicZoneTarget);';
const selectComponentsTo =
  'const { componentsGroupedByCategory, contentTypes, components } = useDataManager();\n    const __dzHost = contentTypes[targetUid] ?? components[targetUid];\n    const dzSchema = __dzHost ? findAttribute(__dzHost.attributes, dynamicZoneTarget) : null;';

const PLUGIN_DZ_DISABLED_FROM =
  'disabled: isTypeDeleted || item.status === "REMOVED",';
const PLUGIN_DZ_DISABLED_TO =
  'disabled: isTypeDeleted || item.status === "REMOVED" || String(type?.uid || "").startsWith("plugin::strapi-column-control"),';

const PLUGIN_DZ_DISABLED_FROM_SQ =
  "disabled: isTypeDeleted || item.status === 'REMOVED',";
const PLUGIN_DZ_DISABLED_TO_SQ =
  "disabled: isTypeDeleted || item.status === 'REMOVED' || String(type?.uid || '').startsWith('plugin::strapi-column-control'),";

const PLUGIN_DZ_DISABLED_LEGACY =
  'disabled: isTypeDeleted || item.status === "REMOVED" || (type.plugin === "strapi-column-control" && String(type.uid || "").startsWith("plugin::strapi-column-control")),';
const PLUGIN_DZ_DISABLED_LEGACY_SQ =
  "disabled: isTypeDeleted || item.status === 'REMOVED' || (type.plugin === 'strapi-column-control' && String(type.uid || '').startsWith('plugin::strapi-column-control')),";

const MENU_FILTER_FROM =
  'links: components.map((component)=>({';
const MENU_FILTER_TO =
  'links: components.filter((component)=>!String(component.uid||"").startsWith("plugin::strapi-column-control")).map((component)=>({';

const SAVE_ERR_CATCH_FROM = `        } catch (err) {
            console.error({
                err
            });
            toggleNotification({
                type: 'danger',
                message: formatMessage({
                    id: 'notification.error',
                    defaultMessage: 'An error occurred'
                })
            });`;

const SAVE_ERR_CATCH_TO = `        } catch (err) {
            console.error({
                err
            });
            const __ctbErrMsg =
                err?.response?.data?.error?.message ||
                (typeof err?.response?.data?.error === 'string' ? err.response.data.error : null) ||
                err?.response?.data?.message ||
                (typeof err?.message === 'string' ? err.message : null);
            toggleNotification({
                type: 'danger',
                message: __ctbErrMsg || formatMessage({
                    id: 'notification.error',
                    defaultMessage: 'An error occurred'
                })
            });`;

/** Shared fixes for CTB source (.mjs) and Vite pre-bundled admin (App-*.js). */
const COMMON_REPLACEMENTS = [
  [
    "category: 'category' in type && type?.category || '',",
    "category: type && 'category' in type ? type.category : '',",
  ],
  [
    'category: "category" in type && (type == null ? void 0 : type.category) || ""',
    'category: type && "category" in type ? type.category : ""',
  ],
  [
    'category: "category" in type ? type.category : void 0',
    'category: type && "category" in type ? type.category : void 0',
  ],
  [
    'category: "category" in type && type.category',
    'category: type && "category" in type ? type.category : void 0',
  ],
  [
    'const type = forTarget === "component" ? components[targetUid] : contentTypes[targetUid];',
    'const type = (forTarget === "component" ? components[targetUid] : contentTypes[targetUid]) ?? (targetUid ? components[targetUid] ?? contentTypes[targetUid] : void 0);',
  ],
  [
    "const type = forTarget === 'component' ? components[targetUid] : contentTypes[targetUid];",
    "const type = (forTarget === 'component' ? components[targetUid] : contentTypes[targetUid]) ?? (targetUid ? components[targetUid] ?? contentTypes[targetUid] : undefined);",
  ],
  [selectComponentsFrom, selectComponentsTo],
  [PLUGIN_DZ_DISABLED_FROM, PLUGIN_DZ_DISABLED_TO],
  [PLUGIN_DZ_DISABLED_FROM_SQ, PLUGIN_DZ_DISABLED_TO_SQ],
  [PLUGIN_DZ_DISABLED_LEGACY, PLUGIN_DZ_DISABLED_TO],
  [PLUGIN_DZ_DISABLED_LEGACY_SQ, PLUGIN_DZ_DISABLED_TO_SQ],
];

const dzFrom = `    const onOpenModalAddComponentsToDZ = useCallback(({ dynamicZoneTarget, targetUid })=>{
        setFormModalNavigationState((prevState)=>({
                ...prevState,
                dynamicZoneTarget,
                targetUid,
                modalType: 'addComponentToDynamicZone',
                forTarget: 'contentType',
                step: '1',
                actionType: 'edit',
                isOpen: true
            }));
    }, []);`;

const dzTo = `    const onOpenModalAddComponentsToDZ = useCallback(({ dynamicZoneTarget, targetUid })=>{
        setFormModalNavigationState((prevState)=>({
                ...prevState,
                dynamicZoneTarget,
                targetUid,
                modalType: 'addComponentToDynamicZone',
                forTarget: prevState.forTarget === 'component' ? 'component' : 'contentType',
                step: '1',
                actionType: 'edit',
                isOpen: true
            }));
    }, []);`;

const createFrom = `    const onOpenModalCreateSchema = useCallback((nextState)=>{
        setFormModalNavigationState((prevState)=>({
                ...prevState,
                ...nextState,
                isOpen: true,
                activeTab: 'basic'
            }));
    }, []);`;

const createTo = `    const onOpenModalCreateSchema = useCallback((nextState)=>{
        const resetTarget =
            nextState.modalType === 'component' && nextState.actionType === 'create';
        setFormModalNavigationState((prevState)=>({
                ...prevState,
                ...nextState,
                ...(resetTarget ? { targetUid: null, dynamicZoneTarget: null } : {}),
                isOpen: true,
                activeTab: 'basic'
            }));
    }, []);`;

function patchCtbSource(ctbRoot) {
  const adminDir = path.join(ctbRoot, 'dist', 'admin', 'components');
  return [
    patchFile(path.join(adminDir, 'SelectComponents.mjs'), [[selectComponentsFrom, selectComponentsTo]]),
    patchFile(path.join(adminDir, 'SelectComponents.js'), [[selectComponentsFrom, selectComponentsTo]]),
    patchFile(path.join(adminDir, 'AttributeRow.mjs'), [
      [PLUGIN_DZ_DISABLED_FROM, PLUGIN_DZ_DISABLED_TO],
      [PLUGIN_DZ_DISABLED_FROM_SQ, PLUGIN_DZ_DISABLED_TO_SQ],
      [PLUGIN_DZ_DISABLED_LEGACY, PLUGIN_DZ_DISABLED_TO],
      [PLUGIN_DZ_DISABLED_LEGACY_SQ, PLUGIN_DZ_DISABLED_TO_SQ],
    ]),
    patchFile(path.join(adminDir, 'AttributeRow.js'), [
      [PLUGIN_DZ_DISABLED_FROM, PLUGIN_DZ_DISABLED_TO],
      [PLUGIN_DZ_DISABLED_FROM_SQ, PLUGIN_DZ_DISABLED_TO_SQ],
      [PLUGIN_DZ_DISABLED_LEGACY, PLUGIN_DZ_DISABLED_TO],
      [PLUGIN_DZ_DISABLED_LEGACY_SQ, PLUGIN_DZ_DISABLED_TO_SQ],
    ]),
    patchFile(path.join(adminDir, 'FormModalHeader.mjs'), COMMON_REPLACEMENTS),
    patchFile(path.join(adminDir, 'FormModalHeader.js'), COMMON_REPLACEMENTS),
    patchFile(path.join(adminDir, 'FormModal', 'FormModal.mjs'), COMMON_REPLACEMENTS),
    patchFile(path.join(adminDir, 'FormModal', 'FormModal.js'), COMMON_REPLACEMENTS),
    patchFile(path.join(adminDir, 'FormModalNavigation', 'FormModalNavigationProvider.mjs'), [
      ...COMMON_REPLACEMENTS,
      [dzFrom, dzTo],
      [createFrom, createTo],
    ]),
    patchFile(path.join(adminDir, 'FormModalNavigation', 'FormModalNavigationProvider.js'), [
      ...COMMON_REPLACEMENTS,
      [dzFrom, dzTo],
      [createFrom, createTo],
    ]),
    patchFile(path.join(adminDir, 'DataManager', 'DataManagerProvider.mjs'), [[SAVE_ERR_CATCH_FROM, SAVE_ERR_CATCH_TO]]),
    patchFile(path.join(adminDir, 'DataManager', 'DataManagerProvider.js'), [[SAVE_ERR_CATCH_FROM, SAVE_ERR_CATCH_TO]]),
    patchFile(path.join(adminDir, 'ContentTypeBuilderNav', 'useContentTypeBuilderMenu.mjs'), [
      [MENU_FILTER_FROM, MENU_FILTER_TO],
    ]),
    patchFile(path.join(adminDir, 'ContentTypeBuilderNav', 'useContentTypeBuilderMenu.js'), [
      [MENU_FILTER_FROM, MENU_FILTER_TO],
    ]),
  ].some(Boolean);
}

const VULNERABLE_SNIPPET = '"category" in type && (type == null';

function viteBundleStillVulnerable(appRoot) {
  const depsDir = path.join(appRoot, 'node_modules', '.strapi', 'vite', 'deps');
  if (!fs.existsSync(depsDir)) {
    return false;
  }
  return fs.readdirSync(depsDir).some((name) => {
    if (!name.startsWith('App-') || !name.endsWith('.js')) {
      return false;
    }
    return fs.readFileSync(path.join(depsDir, name), 'utf8').includes(VULNERABLE_SNIPPET);
  });
}

function patchViteDeps(appRoot) {
  const depsDir = path.join(appRoot, 'node_modules', '.strapi', 'vite', 'deps');
  if (!fs.existsSync(depsDir)) {
    return false;
  }

  let patched = false;
  for (const name of fs.readdirSync(depsDir)) {
    if (!name.startsWith('App-') || !name.endsWith('.js')) {
      continue;
    }
    if (patchFile(path.join(depsDir, name), COMMON_REPLACEMENTS)) {
      patched = true;
      console.info(`[strapi-column-control] Patched Vite bundle ${name}`);
    }
  }
  return patched;
}

function clearViteCache(appRoot) {
  const viteDir = path.join(appRoot, 'node_modules', '.strapi', 'vite');
  if (!fs.existsSync(viteDir)) {
    return false;
  }
  fs.rmSync(viteDir, { recursive: true, force: true });
  console.info(`[strapi-column-control] Cleared ${viteDir} (Strapi will rebundle admin on next develop)`);
  return true;
}

const ctbRoots = collectCtbRoots();
const cmRoots = collectCmRoots();
const appRoots = findStrapiAppRoots();

let anyPatched = false;

for (const ctbRoot of ctbRoots) {
  if (patchCtbSource(ctbRoot)) {
    anyPatched = true;
    console.info(`[strapi-column-control] Patched CTB source at ${ctbRoot}`);
  }
}

for (const cmRoot of cmRoots) {
  if (patchCmDynamicComponent(cmRoot)) {
    anyPatched = true;
    console.info(`[strapi-column-control] Patched CM DynamicComponent at ${cmRoot}`);
  }
}

let clearedCache = false;
for (const appRoot of appRoots) {
  const vitePatched = patchViteDeps(appRoot);
  const cmVitePatched = patchViteDynamicComponent(appRoot);
  if (vitePatched || cmVitePatched) {
    anyPatched = true;
  }
  if (viteBundleStillVulnerable(appRoot)) {
    clearedCache = clearViteCache(appRoot) || clearedCache;
  }
}

if (anyPatched && !clearedCache) {
  for (const appRoot of appRoots) {
    clearedCache = clearViteCache(appRoot) || clearedCache;
  }
}

if (!anyPatched && !clearedCache && ctbRoots.length === 0 && cmRoots.length === 0) {
  console.warn('[strapi-column-control] Strapi admin packages not found; skip patches');
} else if (!anyPatched && !clearedCache) {
  console.info('[strapi-column-control] Strapi admin already patched; no changes');
}
