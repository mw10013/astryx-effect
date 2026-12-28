// Copyright (c) Meta Platforms, Inc. and affiliates.

/** What a press on a table's row or heading, outside its controls, means. */

// Copied from Astryx 0.7.35 `hooks/useClickableContainer.ts`.
const INTERACTIVE_SELECTORS = [
  "button",
  "a",
  "input",
  "select",
  "textarea",
  "summary",
  '[contenteditable]:not([contenteditable="false"])',
  '[role="button"]',
  '[role="link"]',
  '[role="checkbox"]',
  '[role="radio"]',
  '[role="switch"]',
  '[role="tab"]',
  '[role="menuitem"]',
  '[role="menuitemcheckbox"]',
  '[role="menuitemradio"]',
  '[role="option"]',
  '[role="combobox"]',
  '[role="listbox"]',
  '[role="slider"]',
  '[role="spinbutton"]',
  "[popover]",
  "dialog",
  // Ours: a column's resize handle, where Astryx stops the click instead.
  "[data-resize-handle]",
  // Ours: an inline filter. A select's list opens over its button, so the
  // press's click lands on the element around both.
  "[data-table-filter]",
].join(",");

export const belongsToControl = (target: Element, container: Element) => {
  for (
    let current: Element | null = target;
    current !== null && current !== container;
    current = current.parentElement
  ) {
    if (
      (current.matches(INTERACTIVE_SELECTORS) &&
        !current.matches('[aria-readonly="true"]')) ||
      (current instanceof HTMLLabelElement && current.control !== null)
    )
      return true;
  }
  return false;
};

export const hasTextSelection = (container: Element) => {
  const selection = container.ownerDocument.getSelection();
  return (
    selection !== null &&
    !selection.isCollapsed &&
    container.contains(selection.anchorNode)
  );
};
