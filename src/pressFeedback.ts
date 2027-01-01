import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Mount from "effect/ui/Mount";

import { FOCUS_OWNER } from "./focusOwner.ts";

const ONSET = Duration.millis(150);
const FLASH = Duration.millis(100);
const SCROLL_BRAKE = Duration.millis(150);
const TOUCH_MEMORY = Duration.seconds(3);
const SLOP = 10;
const DISABLED = ':disabled,[aria-disabled="true"]';

const insideScrollView = (target: HTMLElement) => {
  const root = target.ownerDocument.scrollingElement;
  let horizontal = true;
  let vertical = true;
  for (let node: HTMLElement | null = target; node; node = node.parentElement) {
    const style = getComputedStyle(node);
    const { touchAction } = style;
    const both = touchAction === "auto" || touchAction === "manipulation";
    horizontal &&= both || touchAction.includes("pan-x");
    vertical &&= both || touchAction.includes("pan-y");
    const scrolls = (overflow: string) =>
      overflow === "auto" ||
      overflow === "scroll" ||
      (node === root && overflow === "visible");
    if (
      (vertical &&
        scrolls(style.overflowY) &&
        node.scrollHeight > node.clientHeight + 1) ||
      (horizontal &&
        scrolls(style.overflowX) &&
        node.scrollWidth > node.clientWidth + 1)
    )
      return true;
    if (style.position === "fixed") return false;
  }
  return false;
};

interface Surface {
  readonly target: HTMLElement;
  readonly release?: () => void;
}

interface TouchTracker {
  mounts: number;
  owner: { target: HTMLElement; clear: () => void } | undefined;
  braking: (target: HTMLElement) => boolean;
  detach: () => void;
}

const NESTED_CONTROL =
  "input, select, textarea, [role='checkbox'], [role='radio'], [role='switch'], [role='slider']";

/** Presses a surface inside another one already took. */
const claimed = new WeakSet<PointerEvent>();

const trackers = new WeakMap<Document, TouchTracker>();

const trackTouches = (doc: Document) => {
  const listeners = new AbortController();
  const options = { capture: true, signal: listeners.signal };
  let touch: { target: Node; at: number } | undefined;
  let scroll: { target: Node; at: number } | undefined;
  const tracker: TouchTracker = {
    mounts: 0,
    owner: undefined,
    braking: (target: HTMLElement) =>
      scroll !== undefined &&
      Date.now() - scroll.at < Duration.toMillis(SCROLL_BRAKE) &&
      scroll.target.contains(target),
    detach: () => {
      if (--tracker.mounts === 0) {
        listeners.abort();
        trackers.delete(doc);
      }
    },
  };
  const remember = (event: PointerEvent) => {
    if (event.pointerType !== "touch" || !event.isPrimary) return;
    if (event.type === "pointerdown") tracker.owner?.clear();
    if (event.target instanceof Node)
      touch = { target: event.target, at: Date.now() };
  };
  doc.addEventListener("pointerdown", remember, options);
  doc.addEventListener("pointerup", remember, options);
  doc.addEventListener(
    "scroll",
    (event) => {
      if (!(event.target instanceof Node)) return;
      if (tracker.owner && event.target.contains(tracker.owner.target))
        tracker.owner.clear();
      if (
        touch &&
        Date.now() - touch.at < Duration.toMillis(TOUCH_MEMORY) &&
        event.target.contains(touch.target)
      )
        scroll = { target: event.target, at: Date.now() };
    },
    options,
  );
  trackers.set(doc, tracker);
  return tracker;
};

const fade = (target: HTMLElement) => {
  target.dataset.astryxPress = "fading";
  const releases = target
    .getAnimations()
    .filter((animation) => animation instanceof CSSAnimation);
  void Promise.allSettled(releases.map(async ({ finished }) => finished)).then(
    () => {
      if (target.dataset.astryxPress === "fading")
        delete target.dataset.astryxPress;
    },
  );
};

export const makePressFeedback = (
  name: string,
  surface: (
    content: HTMLElement,
    control: HTMLElement,
    event: PointerEvent,
  ) => Surface | undefined,
  {
    controlOf = (content) => content.parentElement,
    fades = false,
  }: {
    readonly controlOf?: (content: HTMLElement) => HTMLElement | null;
    readonly fades?: boolean;
  } = {},
) =>
  Mount.make(name, {}, (content: HTMLElement) =>
    Effect.callback<never>(() => {
      const control = controlOf(content);
      if (!control) return;
      const listeners = new AbortController();
      const { signal } = listeners;
      const doc = control.ownerDocument;
      const tracker = trackers.get(doc) ?? trackTouches(doc);
      tracker.mounts++;
      let suppressed = false;
      let contact: PointerEvent | undefined;
      let current: Surface | undefined;
      let timer: number | undefined;

      const release = () => {
        contact = undefined;
        current?.release?.();
      };
      const clear = () => {
        if (tracker.owner?.clear === clear) tracker.owner = undefined;
        window.clearTimeout(timer);
        if (contact) release();
        const target = current?.target;
        current = undefined;
        if (target === undefined) return;
        if (fades && target.dataset.astryxPress === "on") fade(target);
        else delete target.dataset.astryxPress;
      };
      const paint = () => {
        if (!suppressed && current && !current.target.matches(DISABLED))
          current.target.dataset.astryxPress = "on";
      };
      control.addEventListener(
        "pointerdown",
        (event) => {
          if (
            event.pointerType !== "touch" ||
            !event.isPrimary ||
            claimed.has(event) ||
            control.matches(DISABLED) ||
            !matchMedia("(pointer: coarse)").matches
          )
            return;
          current = surface(content, control, event);
          if (!current) return;
          claimed.add(event);
          contact = event;
          tracker.owner = { target: current.target, clear };
          suppressed = tracker.braking(current.target);
          if (insideScrollView(current.target))
            timer = window.setTimeout(paint, Duration.toMillis(ONSET));
          else paint();
        },
        { signal },
      );
      control.addEventListener(
        "pointermove",
        (event) => {
          if (
            contact?.pointerId === event.pointerId &&
            Math.hypot(
              event.clientX - contact.clientX,
              event.clientY - contact.clientY,
            ) > SLOP
          )
            clear();
        },
        { signal },
      );
      control.addEventListener(
        "pointerup",
        (event) => {
          if (contact?.pointerId !== event.pointerId) return;
          release();
          if (current?.target.dataset.astryxPress === "on") {
            clear();
            return;
          }
          window.clearTimeout(timer);
          paint();
          timer = window.setTimeout(clear, Duration.toMillis(FLASH));
        },
        { signal },
      );
      const cancel = (event: PointerEvent) => {
        if (contact?.pointerId === event.pointerId) clear();
      };
      control.addEventListener("pointercancel", cancel, { signal });
      control.addEventListener("lostpointercapture", cancel, { signal });
      return Effect.sync(() => {
        listeners.abort();
        clear();
        tracker.detach();
      });
    }),
  );

/**
 * Astryx's `usePressFeedback` as a mount, for the element that draws the press:
 * a finger's press sets `data-astryx-press`, which Astryx's
 * `interactionOverlayStyles` paint. Inside a scroller it waits until the touch
 * is no scroll. A control inside the element keeps its own press.
 */
export const PressFeedback = makePressFeedback(
  "Astryx.PressFeedback",
  (_content, target, event) => {
    const nested =
      event.target instanceof Element
        ? event.target.closest(NESTED_CONTROL)
        : null;
    return nested !== null &&
      nested !== target &&
      target.contains(nested) &&
      !nested.hasAttribute(FOCUS_OWNER)
      ? undefined
      : { target };
  },
  { controlOf: (content) => content, fades: true },
);
