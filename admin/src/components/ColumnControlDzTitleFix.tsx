import * as React from 'react';
import { useForm } from '@strapi/strapi/admin';

import { normalizeColumnControlDzAccordionTitle } from '../utils/column-admin-label';

function patchTextNode(node: Text, normalized: string): boolean {
  const raw = node.textContent ?? '';
  if (!normalizeColumnControlDzAccordionTitle(raw)) {
    return false;
  }
  if (node.textContent !== normalized) {
    node.textContent = normalized;
  }
  return true;
}

/** Update only the title text inside an accordion trigger — keep icon + typography. */
function patchAccordionTrigger(button: HTMLButtonElement, normalized: string): boolean {
  const walker = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
  let textNode: Text | null;
  while ((textNode = walker.nextNode() as Text | null)) {
    if (patchTextNode(textNode, normalized)) {
      return true;
    }
  }

  for (const el of button.querySelectorAll('p, span, div')) {
    if (el.querySelector('svg')) {
      continue;
    }
    const raw = el.textContent?.trim() ?? '';
    if (normalizeColumnControlDzAccordionTitle(raw)) {
      if (el.textContent !== normalized) {
        el.textContent = normalized;
      }
      return true;
    }
  }

  return false;
}

function patchColumnControlAccordionTitles() {
  document.querySelectorAll('button').forEach((button) => {
    const full = button.textContent?.trim() ?? '';
    const normalized = normalizeColumnControlDzAccordionTitle(full);
    if (!normalized || full === normalized) {
      return;
    }
    patchAccordionTrigger(button, normalized);
  });
}

/**
 * Strapi DZ accordions prefix plugin component UIDs before mainField text.
 * Normalize visible titles to admin_label only (e.g. "Column control · 2 columns").
 */
const ColumnControlDzTitleFix = () => {
  const values = useForm('ColumnControlDzTitleFix', (state) => state.values);

  React.useLayoutEffect(() => {
    patchColumnControlAccordionTitles();
    const frame = requestAnimationFrame(patchColumnControlAccordionTitles);

    const observer = new MutationObserver(() => {
      patchColumnControlAccordionTitles();
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [values]);

  return null;
};

export default ColumnControlDzTitleFix;
