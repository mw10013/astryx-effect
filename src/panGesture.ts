/**
 * Follows one pointer over an element and tells it when a drag starts, moves
 * and ends. The pan, snap point and row swipe mounts are made of it, and a
 * mount of your own can be: run it in the body and `stop` it in the release.
 *
 * - A drag is claimed once it went 10 pixels along `axis`. One that went the
 *   other way first is left to the page, which scrolls, or to an element
 *   around this one.
 * - A pointer drags one element. Of two that would claim it at once, the inner
 *   one does.
 * - A scroller inside that can scroll the way a finger moves keeps the drag.
 *   For a sheet over scrolling content, use `BottomSheet`.
 * - A press on a text field, or inside `data-swipe-ignore`, starts none.
 * - The lift that ends a drag presses nothing, on the element or around it.
 * - A second finger, a canceled pointer or a lost window cancels it.
 */

import {
  type DragAxis,
  isClaimed,
  type Point,
  type Sample,
  velocityAt,
  withSample,
} from "./gestureMath.ts";

type PanPointer = "mouse" | "pen" | "touch";

interface PanOptions {
  readonly axis: DragAxis;
  /** Every pointer by default. */
  readonly pointers?: readonly PanPointer[] | undefined;
  readonly isDisabled?: boolean | undefined;
}

interface PanHandlers {
  /** A pointer is down that may become a drag. */
  readonly onPress?: (() => void) | undefined;
  readonly onStart: (direction: Point) => "take" | "leave";
  /** How far it went since it was claimed. */
  readonly onMove: (moved: Point) => void;
  readonly onEnd: (release: {
    readonly moved: Point;
    readonly velocity: Point;
  }) => void;
  readonly onCancel: () => void;
  /** The press ended, or went to someone else, without a drag. */
  readonly onNoDrag?: (() => void) | undefined;
}

interface PanFollower {
  readonly update: (options: PanOptions) => void;
  readonly stop: () => void;
}

const CLAIM_DISTANCE = 10;

const IGNORED =
  "input, textarea, select, [contenteditable]:not([contenteditable='false']), [data-swipe-ignore]";

const TOUCH_ACTION: Readonly<Record<DragAxis, string>> = {
  x: "pan-y pinch-zoom",
  y: "pan-x pinch-zoom",
  both: "pinch-zoom",
};

const owners = new Map<number, object>();

/** Makes `gesture` the one that `pointerId` acts for, unless another is. */
export const claimPointer = (pointerId: number, gesture: object): boolean => {
  const owner = owners.get(pointerId);
  if (owner !== undefined && owner !== gesture) return false;
  owners.set(pointerId, gesture);
  return true;
};

export const releasePointer = (pointerId: number, gesture: object) => {
  if (owners.get(pointerId) === gesture) owners.delete(pointerId);
};

const isIgnored = (event: PointerEvent, node: HTMLElement): boolean => {
  for (const target of event.composedPath()) {
    if (target === node) return false;
    if (target instanceof Element && target.matches(IGNORED)) return true;
  }
  return false;
};

const scrollsAlong = (
  element: Element,
  axis: "x" | "y",
  finger: number,
): boolean => {
  const style = getComputedStyle(element);
  const overflow = axis === "x" ? style.overflowX : style.overflowY;
  if (overflow !== "auto" && overflow !== "scroll") return false;
  const room =
    axis === "x"
      ? element.scrollWidth - element.clientWidth
      : element.scrollHeight - element.clientHeight;
  const at = axis === "x" ? element.scrollLeft : element.scrollTop;
  const isRtl = axis === "x" && style.direction === "rtl";
  const [least, most] = isRtl ? [-room, 0] : [0, room];
  // The scroll position can stop a fraction of a pixel short of its end.
  return finger > 0 ? at > least + 1 : at < most - 1;
};

/** Whether something between `target` and `node` scrolls as the finger moves. */
const hasScrollerFor = (
  { x, y }: Point,
  target: EventTarget | null,
  node: HTMLElement,
): boolean => {
  const [axis, finger] =
    Math.abs(x) >= Math.abs(y) ? (["x", x] as const) : (["y", y] as const);
  let element = target instanceof Element ? target : null;
  while (element !== null && element !== node) {
    if (scrollsAlong(element, axis, finger)) return true;
    element = element.parentElement;
  }
  return false;
};

interface Press {
  readonly id: number;
  readonly from: Point;
  readonly target: EventTarget | null;
  samples: readonly Sample[];
  /** Where the drag was claimed. */
  start: Point | undefined;
  readonly listeners: AbortController;
}

const between = (from: Point, to: Point): Point => ({
  x: to.x - from.x,
  y: to.y - from.y,
});

export const followPan = (
  node: HTMLElement,
  initial: PanOptions,
  handlers: PanHandlers,
): PanFollower => {
  const { ownerDocument: document } = node;
  const { documentElement: root } = document;
  const window = document.defaultView;
  let options = initial;
  let press: Press | undefined;
  let rootCursor = "";
  const listening = new AbortController();
  const inline = {
    touchAction: node.style.touchAction,
    userSelect: node.style.userSelect,
  };

  const takes = (pointer: string) =>
    options.pointers === undefined ||
    options.pointers.some((taken) => taken === pointer);

  const applyStyle = () => {
    const isOn = options.isDisabled !== true;
    node.style.touchAction = isOn
      ? TOUCH_ACTION[options.axis]
      : inline.touchAction;
    node.style.userSelect = isOn && takes("mouse") ? "none" : inline.userSelect;
  };

  const drop = () => {
    if (press === undefined) return undefined;
    const dropped = press;
    press = undefined;
    if (dropped.start !== undefined) root.style.cursor = rootCursor;
    dropped.listeners.abort();
    releasePointer(dropped.id, listening);
    return dropped;
  };
  const cancel = () => {
    const dropped = drop();
    if (dropped === undefined) return;
    if (dropped.start === undefined) handlers.onNoDrag?.();
    else handlers.onCancel();
  };

  const move = (event: PointerEvent) => {
    if (press === undefined || event.pointerId !== press.id) return;
    if (event.pointerType === "mouse" && event.buttons === 0) {
      cancel();
      return;
    }
    const at: Point = { x: event.clientX, y: event.clientY };
    press.samples = withSample(press.samples, {
      ...at,
      timeMs: event.timeStamp,
    });
    if (press.start !== undefined) {
      handlers.onMove(between(press.start, at));
      return;
    }
    const direction = between(press.from, at);
    const claimed = isClaimed(direction, options.axis, CLAIM_DISTANCE);
    if (claimed === undefined) return;
    const isTaken =
      claimed &&
      (event.pointerType === "mouse" ||
        !hasScrollerFor(direction, press.target, node)) &&
      claimPointer(press.id, listening) &&
      handlers.onStart(direction) === "take";
    if (!isTaken) {
      cancel();
      return;
    }
    press.start = at;
    // The lift's click goes to what holds the pointer. The page's root has none
    // of the app's controls around it, and draws the cursor meanwhile.
    rootCursor = root.style.cursor;
    root.style.cursor = getComputedStyle(node).cursor;
    root.setPointerCapture(press.id);
  };

  const lift = (event: PointerEvent) => {
    if (press === undefined || event.pointerId !== press.id) return;
    const at: Point = { x: event.clientX, y: event.clientY };
    const { samples, start } = press;
    drop();
    if (start === undefined) {
      handlers.onNoDrag?.();
      return;
    }
    handlers.onEnd({
      moved: between(start, at),
      velocity: velocityAt(samples, event.timeStamp),
    });
  };

  const down = (event: PointerEvent) => {
    if (
      press !== undefined ||
      options.isDisabled === true ||
      event.button !== 0 ||
      !event.isPrimary ||
      !takes(event.pointerType) ||
      isIgnored(event, node)
    )
      return;
    const from: Point = { x: event.clientX, y: event.clientY };
    const listeners = new AbortController();
    const { signal } = listeners;
    press = {
      id: event.pointerId,
      from,
      target: event.target,
      samples: [{ ...from, timeMs: event.timeStamp }],
      start: undefined,
      listeners,
    };
    const isThis = (run: () => void) => (other: PointerEvent) => {
      if (other.pointerId === event.pointerId) run();
    };
    document.addEventListener("pointermove", move, { signal });
    document.addEventListener("pointerup", lift, { signal });
    document.addEventListener("pointercancel", isThis(cancel), { signal });
    root.addEventListener(
      "lostpointercapture",
      // A child's own capture ends as the drag takes the pointer from it.
      (other) => {
        if (other.target === root && other.pointerId === event.pointerId)
          cancel();
      },
      { signal },
    );
    document.addEventListener(
      "pointerdown",
      (other) => {
        if (other !== event && other.pointerType === "touch") cancel();
      },
      { signal },
    );
    window?.addEventListener("blur", cancel, { signal });
    handlers.onPress?.();
  };

  node.addEventListener("pointerdown", down, { signal: listening.signal });
  // Inside a scroller that is at its end, the element's `touch-action` does not
  // count, and the browser would cancel the pointer to scroll what is around.
  node.addEventListener(
    "touchmove",
    (event) => {
      if (press?.start !== undefined && event.cancelable)
        event.preventDefault();
    },
    { signal: listening.signal, passive: false },
  );
  // The browser's own drag of a link or an image cancels the pointer.
  node.addEventListener(
    "dragstart",
    (event) => {
      if (press !== undefined) event.preventDefault();
    },
    { signal: listening.signal },
  );
  applyStyle();

  return {
    update: (next) => {
      options = next;
      applyStyle();
      if (next.isDisabled === true) cancel();
    },
    stop: () => {
      listening.abort();
      drop();
      Object.assign(node.style, inline);
    },
  };
};
