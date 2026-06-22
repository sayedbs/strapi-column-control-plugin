import type { ComponentType } from 'react';

import { CtbSafeSelectComponents } from '../components/CtbSafeSelectComponents';

type CtbFormsApi = {
  components?: {
    inputs?: Record<string, ComponentType<unknown>>;
  };
};

/**
 * Overrides CTB's select-components input (spread after built-ins in FormModal).
 */
export function registerCtbSafeInputs(app: { getPlugin: (name: string) => unknown }) {
  const ctb = app.getPlugin('content-type-builder') as { apis?: { forms?: CtbFormsApi } } | null;
  const inputs = ctb?.apis?.forms?.components?.inputs;
  if (!inputs) {
    return;
  }

  // Must override the built-in id (forms.add skips when the key already exists).
  inputs['select-components'] = CtbSafeSelectComponents as ComponentType<unknown>;
}
