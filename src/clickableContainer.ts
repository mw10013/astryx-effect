// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Ported from Astryx 0.7.23 `hooks/useClickableContainer.ts`, as a mount on the
 * container: a click on the container's surface clicks its own control, the
 * hidden button, link or checkbox marked `FOCUS_OWNER`, so the control's
 * own behavior runs; a click on a nested control stays with that control.
 * A link opens in a new tab on a Ctrl, Cmd or middle click, or with
 * `target="_blank"`. A press on a nested control turns off the container's
 * `:active` paint until the press ends.
 *
 * Left out: the press controller's touch paint, which `cancelPress` ends;
 * Astryx's own-action label check, since no port puts a `<label>` on its
 * own control.
 */

import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import * as Mount from "effect/ui/Mount";

import { FOCUS_OWNER } from "./focusOwner.ts";

/**
 * Marks a clickable container, so a container inside it owns its clicks. The
 * card sets it in its view.
 */
export const PRESSABLE_CONTAINER = "data-pressable-container";

// Copied from Astryx 0.7.23 `hooks/useClickableContainer.ts`.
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
  `[${PRESSABLE_CONTAINER}]`,
].join(",");

const NESTED_PRESS_PAINT = "--_nested-press-paint";

/** Whether `target`, or an element up to `container`, is a control or a control's label. */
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

/** A click that ends a text drag inside the container is not a click on it. */
export const hasTextSelection = (container: Element) => {
  const selection = container.ownerDocument.getSelection();
  return (
    selection !== null &&
    !selection.isCollapsed &&
    container.contains(selection.anchorNode)
  );
};

const ownControl = (container: HTMLElement) =>
  container.querySelector<HTMLElement>(
    `:scope > [${FOCUS_OWNER}], :scope > [style="display:contents"] > [${FOCUS_OWNER}]`,
  );

const isSurfaceClick = (container: HTMLElement, event: MouseEvent) =>
  event.target instanceof Element &&
  (event.target === container || !belongsToControl(event.target, container)) &&
  !hasTextSelection(container);

/** The link's address, unless the scheme could run script. */
const safeHref = (control: HTMLElement) =>
  control instanceof HTMLAnchorElement &&
  control.href !== "" &&
  (control.protocol === "http:" || control.protocol === "https:")
    ? control.href
    : undefined;

const openInNewTab = (container: HTMLElement, href: string) => {
  container.ownerDocument.defaultView?.open(href, "_blank", "noopener");
};

const onClick = (container: HTMLElement, event: MouseEvent) => {
  if (!isSurfaceClick(container, event)) return;
  const control = ownControl(container);
  if (control === null) return;
  const href = safeHref(control);
  if (
    href !== undefined &&
    (control.getAttribute("target") === "_blank" ||
      event.ctrlKey ||
      event.metaKey)
  ) {
    openInNewTab(container, href);
    return;
  }
  control.click();
};

const onAuxClick = (container: HTMLElement, event: MouseEvent) => {
  if (event.button !== 1 || !isSurfaceClick(container, event)) return;
  const control = ownControl(container);
  const href = control === null ? undefined : safeHref(control);
  if (href !== undefined) openInNewTab(container, href);
};

const onPointerDown = (container: HTMLElement, event: PointerEvent) => {
  container.style.removeProperty(NESTED_PRESS_PAINT);
  const { target } = event;
  if (
    !(target instanceof Element) ||
    target === container ||
    !belongsToControl(target, container) ||
    ownControl(container)?.contains(target) === true ||
    event.pointerType === "touch"
  )
    return;
  container.style.setProperty(NESTED_PRESS_PAINT, "var(--_nested-press-rest)");
  const view = container.ownerDocument.defaultView;
  const end = () => {
    container.style.removeProperty(NESTED_PRESS_PAINT);
    view?.removeEventListener("pointerup", end);
    view?.removeEventListener("pointercancel", end);
  };
  view?.addEventListener("pointerup", end);
  view?.addEventListener("pointercancel", end);
};

/**
 * Makes the container's surface a click on its own control. Put it on the
 * container of an enabled `ClickableCard` or `SelectableCard`.
 */
export const ClickableContainer = Mount.makeStream(
  "ClickableContainer",
  {},
  (container: HTMLElement) =>
    Stream.mergeAll(
      [
        Stream.fromEventListener<MouseEvent>(container, "click").pipe(
          Stream.tap((event) =>
            Effect.sync(() => {
              onClick(container, event);
            }),
          ),
        ),
        Stream.fromEventListener<MouseEvent>(container, "auxclick").pipe(
          Stream.tap((event) =>
            Effect.sync(() => {
              onAuxClick(container, event);
            }),
          ),
        ),
        Stream.fromEventListener<PointerEvent>(container, "pointerdown").pipe(
          Stream.tap((event) =>
            Effect.sync(() => {
              onPointerDown(container, event);
            }),
          ),
        ),
      ],
      { concurrency: "unbounded" },
    ).pipe(Stream.drain),
);
