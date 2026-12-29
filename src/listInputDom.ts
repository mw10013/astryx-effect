// Copyright (c) Meta Platforms, Inc. and affiliates.

/** Where a `ListInput` puts the focus and the page after a record changes. */

/** Marks what holds a record's reorder handle, which is no field. */
export const RECORD_HANDLE_ATTR = "data-astryx-record-handle";

const FOCUSABLE =
  'input:not([type="hidden"]), select, textarea, button, [tabindex]:not([tabindex="-1"])';

/** The first field of a record that can take the focus. */
export const firstFieldOf = (record: Element): HTMLElement | undefined =>
  [...record.querySelectorAll<HTMLElement>(FOCUSABLE)].find(
    (control) =>
      !control.matches(":disabled") &&
      control.closest(`[${RECORD_HANDLE_ATTR}]`) === null,
  );

/** Whether the focus is still where the change left it: on `action`, or lost. */
export const isFocusFree = (action: Element): boolean => {
  const active = action.ownerDocument.activeElement;
  return (
    active === null || active === action.ownerDocument.body || active === action
  );
};

const parentsOf = (element: Element): readonly Element[] =>
  element.parentElement === null
    ? []
    : [element.parentElement, ...parentsOf(element.parentElement)];

const overflowOf = (element: Element) => getComputedStyle(element).overflowY;

/** Scrolls whatever is around `element` until its top is back at `top`. */
export const keepAt = (element: Element, top: number): void => {
  const root = element.ownerDocument.scrollingElement;
  const scrollers = parentsOf(element).filter(
    (parent) =>
      parent === root ||
      (/auto|scroll/u.test(overflowOf(parent)) &&
        parent.scrollHeight > parent.clientHeight),
  );
  for (const scroller of scrollers) {
    const delta = element.getBoundingClientRect().top - top;
    if (Math.abs(delta) < 0.5) return;
    scroller.scrollBy({ top: delta, behavior: "instant" });
  }
};

/** Whether the element's middle is in sight, past every box that clips it. */
export const isInSight = (element: Element): boolean => {
  const box = element.getBoundingClientRect();
  const middle = (box.top + box.bottom) / 2;
  const root = element.ownerDocument.scrollingElement;
  return (
    middle >= 0 &&
    middle <= window.innerHeight &&
    parentsOf(element).every((parent) => {
      if (parent === root || overflowOf(parent) === "visible") return true;
      const top = parent.getBoundingClientRect().top + parent.clientTop;
      return middle >= top && middle <= top + parent.clientHeight;
    })
  );
};
