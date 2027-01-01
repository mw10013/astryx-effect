import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Mount from "effect/ui/Mount";

import { FOCUS_OWNER } from "./focusOwner.ts";

const ONSET = Duration.millis(150);
const FLASH = Duration.millis(100);
const SCROLL_BRAKE = Duration.millis(150);
const TOUCH_MEMORY = Duration.seconds(3);
const CLICK_WAIT = Duration.millis(300);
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

export const afterTouchClick = (restore: () => void) => {
  const finish = () => {
    window.clearTimeout(timer);
    window.removeEventListener("click", finish, { capture: true });
    window.removeEventListener("pointerdown", finish, { capture: true });
    restore();
  };
  const timer = window.setTimeout(finish, Duration.toMillis(CLICK_WAIT));
  window.addEventListener("click", finish, { capture: true });
  window.addEventListener("pointerdown", finish, { capture: true });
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

/** Marks the element whose Astryx overlay styles draw the press. */
export const PRESSABLE = "data-astryx-pressable";
/** Marks the control inside a {@link PRESSABLE} that the element is for. */
export const PRESS_ACTION = "data-astryx-press-action";

const CONTROL =
  "button, a[href], input, select, textarea, [role='slider'], [popover], dialog";

const takenByInner = new WeakSet<PointerEvent>();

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
    .filter(
      (animation) =>
        animation instanceof CSSAnimation &&
        Number.isFinite(Number(animation.effect?.getComputedTiming().endTime)),
    );
  void Promise.allSettled(releases.map(async ({ finished }) => finished)).then(
    () => {
      if (target.dataset.astryxPress === "fading")
        delete target.dataset.astryxPress;
    },
  );
};

const followPresses = (
  root: HTMLElement | Document,
  doc: Document,
  surfaceOf: (event: PointerEvent) => Surface | undefined,
  end: (target: HTMLElement) => void,
) => {
  const listeners = new AbortController();
  const { signal } = listeners;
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
    if (target?.dataset.astryxPress === "on") end(target);
  };
  const paint = () => {
    if (!suppressed && current && !current.target.matches(DISABLED))
      current.target.dataset.astryxPress = "on";
  };
  const down = (event: PointerEvent) => {
    if (
      event.pointerType !== "touch" ||
      !event.isPrimary ||
      takenByInner.has(event) ||
      !matchMedia("(pointer: coarse)").matches
    )
      return;
    current = surfaceOf(event);
    if (!current) return;
    takenByInner.add(event);
    contact = event;
    tracker.owner = { target: current.target, clear };
    suppressed = tracker.braking(current.target);
    if (insideScrollView(current.target))
      timer = window.setTimeout(paint, Duration.toMillis(ONSET));
    else paint();
  };
  const move = (event: PointerEvent) => {
    if (
      contact?.pointerId === event.pointerId &&
      Math.hypot(
        event.clientX - contact.clientX,
        event.clientY - contact.clientY,
      ) > SLOP
    )
      clear();
  };
  const up = (event: PointerEvent) => {
    if (contact?.pointerId !== event.pointerId) return;
    release();
    if (current?.target.dataset.astryxPress === "on") {
      clear();
      return;
    }
    window.clearTimeout(timer);
    paint();
    timer = window.setTimeout(clear, Duration.toMillis(FLASH));
  };
  const cancel = (event: PointerEvent) => {
    if (contact?.pointerId === event.pointerId) clear();
  };
  for (const [name, listener] of [
    ["pointerdown", down],
    ["pointermove", move],
    ["pointerup", up],
    ["pointercancel", cancel],
    ["lostpointercapture", cancel],
  ] as const)
    // `root` is a union, whose `addEventListener` overloads do not merge.
    (root as HTMLElement).addEventListener(name, listener, { signal });
  return () => {
    listeners.abort();
    clear();
    tracker.detach();
  };
};

export const makePressFeedback = (
  name: string,
  surface: (
    content: HTMLElement,
    control: HTMLElement,
    event: PointerEvent,
  ) => Surface | undefined,
) =>
  Mount.make(name, {}, (content: HTMLElement) =>
    Effect.callback<never>(() => {
      const control = content.parentElement;
      if (!control) return;
      const stop = followPresses(
        control,
        control.ownerDocument,
        (event) => {
          if (!control.matches(DISABLED))
            return surface(content, control, event);
          takenByInner.add(event);
          return undefined;
        },
        (target) => {
          delete target.dataset.astryxPress;
        },
      );
      return Effect.sync(stop);
    }),
  );

/**
 * The element a press paints, unless it lands on another control inside it or
 * in a popup drawn there.
 */
const pressableAt = ({
  target,
}: PointerEvent | KeyboardEvent): Surface | undefined => {
  if (!(target instanceof Element)) return undefined;
  const surface = target.closest<HTMLElement>(`[${PRESSABLE}]`);
  const control = target.closest(CONTROL);
  if (surface === null || surface.matches(DISABLED)) return undefined;
  return control === null ||
    !surface.contains(control) ||
    control === surface ||
    (control.matches(`[${FOCUS_OWNER}], [${PRESS_ACTION}]`) &&
      !control.matches(DISABLED))
    ? { target: surface }
    : undefined;
};

const holdSpace = (event: KeyboardEvent) => {
  const { target } = event;
  if (
    event.key !== " " ||
    event.repeat ||
    event.isComposing ||
    event.defaultPrevented ||
    !(target instanceof HTMLButtonElement) ||
    !matchMedia("(pointer: coarse)").matches
  )
    return;
  const surface = pressableAt(event)?.target;
  if (!surface) return;
  const tracker = trackers.get(target.ownerDocument);
  if (tracker?.owner?.target === surface) tracker.owner.clear();
  surface.dataset.astryxPress = "on";
  const listeners = new AbortController();
  const { signal } = listeners;
  const release = () => {
    listeners.abort();
    fade(surface);
  };
  window.addEventListener(
    "keyup",
    (up) => {
      if (up.key === " ") release();
    },
    { capture: true, signal },
  );
  window.addEventListener("blur", release, { capture: true, signal });
  window.addEventListener("pointerdown", release, { capture: true, signal });
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) release();
    },
    { signal },
  );
};

// An element takes one mount, and an app may chain its own on a `Link` or a
// card, so one listener per page follows the marked elements, as Astryx's does.
if (typeof document !== "undefined") {
  followPresses(document, document, pressableAt, fade);
  window.addEventListener("keydown", holdSpace);
}
