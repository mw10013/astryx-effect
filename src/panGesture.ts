/**
 * Follows one pointer over an element and tells it when a drag starts, moves
 * and ends. The pan, snap point and row swipe mounts are made of it, and a
 * mount of your own can be: run it in the body and `stop` it in the release.
 *
 * - A drag is claimed once it went `distance` along `axis`. One that went the
 *   other way first is left to the page, which scrolls, or to an element
 *   around this one.
 * - A pointer drags one element. Of two that would claim it at once, the inner
 *   one does.
 * - A press on a text field, or inside `data-swipe-ignore`, starts none.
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

export type PanPointer = "mouse" | "pen" | "touch";

export interface PanOptions {
  readonly axis: DragAxis;
  /** How far a drag goes before it is claimed; 10 pixels by default. */
  readonly distance?: number | undefined;
  /** Every pointer by default. */
  readonly pointers?: readonly PanPointer[] | undefined;
  readonly isDisabled?: boolean | undefined;
}

export interface PanHandlers {
  /** A pointer is down that may become a drag. */
  readonly onPress?: (() => void) | undefined;
  /** The drag is claimed. `false` leaves it to others after all. */
  readonly onStart: (direction: Point) => boolean | undefined;
  /** How far it went since it was claimed. */
  readonly onMove: (moved: Point) => void;
  readonly onEnd: (release: {
    readonly moved: Point;
    readonly velocity: Point;
  }) => void;
  readonly onCancel: () => void;
  /** There was no drag: the pointer went up, `isTap`, or it is not ours. */
  readonly onPass?: ((isTap: boolean) => void) | undefined;
}

export interface PanFollower {
  readonly update: (options: PanOptions) => void;
  readonly stop: () => void;
}

export const CLAIM_DISTANCE = 10;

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

interface Press {
  readonly id: number;
  readonly from: Point;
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
  const window = document.defaultView;
  let options = initial;
  let press: Press | undefined;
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
    dropped.listeners.abort();
    releasePointer(dropped.id, listening);
    return dropped;
  };
  const cancel = () => {
    const dropped = drop();
    if (dropped === undefined) return;
    if (dropped.start === undefined) handlers.onPass?.(false);
    else handlers.onCancel();
  };

  const move = (event: PointerEvent) => {
    if (press === undefined || event.pointerId !== press.id) return;
    if (event.pointerType === "mouse" && event.buttons === 0) {
      cancel();
      return;
    }
    const at: Point = { x: event.clientX, y: event.clientY };
    press.samples = withSample(press.samples, { ...at, time: event.timeStamp });
    if (press.start !== undefined) {
      handlers.onMove(between(press.start, at));
      return;
    }
    const direction = between(press.from, at);
    const claimed = isClaimed(
      direction,
      options.axis,
      options.distance ?? CLAIM_DISTANCE,
    );
    if (claimed === undefined) return;
    if (!claimed || !claimPointer(press.id, listening)) {
      cancel();
      return;
    }
    if (handlers.onStart(direction) === false) {
      cancel();
      return;
    }
    press.start = at;
    node.setPointerCapture(press.id);
  };

  const lift = (event: PointerEvent) => {
    if (press === undefined || event.pointerId !== press.id) return;
    const at: Point = { x: event.clientX, y: event.clientY };
    const { samples, start } = press;
    drop();
    if (start === undefined) {
      handlers.onPass?.(true);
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
      samples: [{ ...from, time: event.timeStamp }],
      start: undefined,
      listeners,
    };
    const isThis = (run: () => void) => (other: PointerEvent) => {
      if (other.pointerId === event.pointerId) run();
    };
    document.addEventListener("pointermove", move, { signal });
    document.addEventListener("pointerup", lift, { signal });
    document.addEventListener("pointercancel", isThis(cancel), { signal });
    node.addEventListener(
      "lostpointercapture",
      // A child's own capture ends as the drag takes the pointer from it.
      (other) => {
        if (other.target === node && other.pointerId === event.pointerId)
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
