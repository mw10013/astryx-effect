// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * A finger's swipe on a row, after Astryx 0.7.35 `Swipe/useSwipeAction.ts`. It
 * moves the row by the custom properties that `SwipeActions` draws from, and
 * sends where the row comes to rest.
 */

import * as Schema from "effect/Schema";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";

import {
  confirmedTravel,
  confirmTravel,
  type Point,
  swipeRelease,
} from "./gestureMath.ts";
import { gestureStream } from "./gestureStream.ts";
import { clampTo, makeMover, type Spring, springTo } from "./motion.ts";
import { followPan } from "./panGesture.ts";

export const SWIPE_PANEL_ATTR = "data-swipe-panel";
export const SWIPE_ACTION_ATTR = "data-swipe-action";

export const SwipeSide = Schema.Literals(["leading", "trailing"]);
export type SwipeSide = typeof SwipeSide.Type;

const SwipeSideArgs = Schema.Struct({
  /** The side's actions, the outermost last. */
  ids: Schema.Array(Schema.String),
  /** Whether a full swipe performs the outermost action. */
  canPerform: Schema.Boolean,
  /** Whether the row then stays out, for the app to remove. */
  hasRemoval: Schema.Boolean,
});

export const TrackRowSwipeArgs = Schema.Struct({
  open: Schema.UndefinedOr(SwipeSide),
  behavior: Schema.Literals(["reveal", "commit"]),
  leading: Schema.UndefinedOr(SwipeSideArgs),
  trailing: Schema.UndefinedOr(SwipeSideArgs),
});
export type TrackRowSwipeArgs = typeof TrackRowSwipeArgs.Type;

export const RowSwipeEvent = UiSchema.TaggedEnum({
  Opened: { side: SwipeSide },
  Closed: {},
  /** A full swipe slid the row out. */
  Performed: { side: SwipeSide },
});
export type RowSwipeEvent = typeof RowSwipeEvent.Type;

const CLAIM = 8;
// Past the row's far edge, so no line of the row is left there.
const SLIDE_OUT_PAST = 24;
// `UISwipeActionsConfiguration`'s, in Astryx 0.7.35 `motion/uikit/swipeActions.ts`.
const SPRING: Spring = { response: (2 * Math.PI) / 10, dampingRatio: 1 };

const FOCUSABLE =
  'button:not(:disabled), a[href], input:not(:disabled), [tabindex]:not([tabindex="-1"])';

const TRAVEL = "--_item-swipe-travel";
const CONFIRM = "--_item-swipe-confirm";

interface Shown {
  readonly side: SwipeSide;
  /** 1 when the row moves right to show the side, else -1. */
  readonly sign: 1 | -1;
  readonly open: number;
  readonly row: number;
}

const startRowSwipe = (
  node: HTMLElement,
  initial: TrackRowSwipeArgs,
  send: (event: RowSwipeEvent) => void,
) => {
  const { ownerDocument: document } = node;
  const window = document.defaultView ?? globalThis.window;
  let args = initial;
  let goal: SwipeSide | "out" | undefined;
  let shown: Shown | undefined;
  let origin = 0;
  let claimed = 0;
  let isDragging = false;
  let isConfirmed = false;
  let wasConfirmed = false;
  let canPerform = false;
  let leaving: SwipeSide | undefined;

  const panelOf = (side: SwipeSide) =>
    node.querySelector<HTMLElement>(`:scope > [${SWIPE_PANEL_ATTR}="${side}"]`);

  const travelOf = (travel: number, confirm: number): number =>
    shown === undefined || !isDragging
      ? travel
      : travel + confirm * Math.max(0, confirmedTravel(shown) - travel);

  const mover = makeMover(
    window,
    { travel: 0, confirm: 0 },
    ({ travel, confirm }) => {
      if (shown === undefined) return;
      const moved = Math.max(0, travelOf(travel, confirm));
      node.style.setProperty(TRAVEL, `${String(shown.sign * moved)}px`);
      node.style.setProperty(CONFIRM, String(confirm));
      if (leaving !== undefined && moved >= shown.row) perform(leaving);
    },
  );

  const show = (side: SwipeSide) => {
    const panel = panelOf(side);
    const widths = [
      ...(panel?.querySelectorAll<HTMLElement>(`[${SWIPE_ACTION_ATTR}]`) ?? []),
    ].map((action) => action.getBoundingClientRect().width);
    const open = widths.reduce((sum, width) => sum + width, 0);
    const isRtl = window.getComputedStyle(node).direction === "rtl";
    const sign = (side === "leading") === isRtl ? -1 : 1;
    shown = { side, sign, open, row: node.offsetWidth };
    const geometry = {
      "--_item-swipe-pin": `${String(sign * open)}px`,
      "--_item-swipe-sign": String(sign),
      "--_item-swipe-open": `${String(open)}px`,
      "--_item-swipe-slide": `${String(sign * (open - (widths.at(-1) ?? 0)))}px`,
    };
    for (const [name, value] of Object.entries(geometry))
      panel?.style.setProperty(name, value);
  };
  const hide = () => {
    shown = undefined;
    node.style.removeProperty(TRAVEL);
    node.style.removeProperty(CONFIRM);
  };

  /** Focus does not stay on an action the row covers. */
  const leavePanel = () => {
    const { activeElement } = document;
    const panel = activeElement?.closest(`[${SWIPE_PANEL_ATTR}]`);
    if (panel?.parentElement !== node) return;
    const own = [...node.querySelectorAll<HTMLElement>(FOCUSABLE)].find(
      (element) => element.closest(`[${SWIPE_PANEL_ATTR}]`) === null,
    );
    if (own === undefined) node.tabIndex = -1;
    (own ?? node).focus({ preventScroll: true });
  };

  const close = (velocity?: number) => {
    goal = undefined;
    leavePanel();
    mover.play(
      {
        travel: springTo(0, SPRING, { velocity }),
        confirm: springTo(0, SPRING, { tolerance: 0.001 }),
      },
      hide,
    );
  };
  const open = (side: SwipeSide, velocity?: number) => {
    if (shown?.side !== side) mover.set({ travel: 0, confirm: 0 });
    show(side);
    goal = side;
    mover.play({
      travel: springTo(shown?.open ?? 0, SPRING, { velocity }),
      confirm: springTo(0, SPRING, { tolerance: 0.001 }),
    });
  };
  const slideOut = (side: SwipeSide, { row }: Shown, velocity: number) => {
    goal = "out";
    leaving = side;
    mover.play({
      travel: springTo(row + SLIDE_OUT_PAST, SPRING, { velocity }),
      confirm: springTo(1, SPRING, { tolerance: 0.001 }),
    });
  };
  const perform = (side: SwipeSide) => {
    leaving = undefined;
    send(RowSwipeEvent.Performed({ side }));
    if (args[side]?.hasRemoval !== true) close();
  };
  const resume = () => {
    if (goal === "out") return;
    if (goal === undefined) {
      if (shown !== undefined) close();
    } else open(goal);
  };
  const closeAndSend = (velocity?: number) => {
    close(velocity);
    if (args.open !== undefined) send(RowSwipeEvent.Closed());
  };

  const sideFor = ({ x }: Point): SwipeSide | undefined => {
    if (shown !== undefined && mover.at("travel").position > 0)
      return shown.side;
    const isRtl = window.getComputedStyle(node).direction === "rtl";
    const side = x > 0 === isRtl ? "trailing" : "leading";
    return args[side] === undefined ? undefined : side;
  };

  /** The row stays where the finger and a confirmed swipe have it. */
  const endDrag = (): number => {
    const travel = travelOf(
      mover.at("travel").position,
      mover.at("confirm").position,
    );
    isDragging = false;
    mover.set({ travel });
    return travel;
  };

  const follower = followPan(
    node,
    { axis: "x", distance: CLAIM, pointers: ["touch", "pen"] },
    {
      onPress: () => {
        if (goal !== "out") mover.stop();
      },
      onPass: (isTap) => {
        const { activeElement } = document;
        const isFocused =
          activeElement?.closest(`[${SWIPE_PANEL_ATTR}]`)?.parentElement ===
          node;
        // As in UIKit, a scroll closes the row it starts on.
        const isOpen = goal !== undefined && goal !== "out";
        if (isOpen && !isTap && !isFocused) closeAndSend();
        else resume();
      },
      onStart: (direction) => {
        if (goal === "out") return false;
        const side = sideFor(direction);
        if (side === undefined) return false;
        origin = mover.at("travel").position;
        mover.set({ confirm: 0 });
        show(side);
        const actions = args[side];
        canPerform =
          actions?.canPerform === true &&
          (actions.ids.length < 2 || goal === side);
        claimed = direction.x;
        isDragging = true;
        isConfirmed = false;
        wasConfirmed = false;
        return true;
      },
      onMove: ({ x }) => {
        if (shown === undefined) return;
        const travel = clampTo(origin + shown.sign * (x + claimed), {
          min: 0,
          max: shown.row,
        });
        const confirms = canPerform && travel >= confirmTravel(shown);
        mover.set({ travel });
        if (confirms === isConfirmed) return;
        isConfirmed = confirms;
        wasConfirmed ||= confirms;
        mover.play({
          confirm: springTo(confirms ? 1 : 0, SPRING, { tolerance: 0.001 }),
        });
      },
      onEnd: (release) => {
        if (shown === undefined) return;
        const { side, sign } = shown;
        const velocity = sign * release.velocity.x;
        const travel = endDrag();
        const next = swipeRelease({
          travel,
          velocity,
          isConfirmed,
          wasConfirmed,
          behavior: args.behavior,
          open: shown.open,
        });
        if (next === "perform") slideOut(side, shown, Math.max(0, velocity));
        else if (next === "close") closeAndSend(velocity);
        else {
          open(side, velocity);
          send(RowSwipeEvent.Opened({ side }));
        }
      },
      onCancel: () => {
        endDrag();
        resume();
      },
    },
  );

  const listening = new AbortController();
  document.addEventListener(
    "pointerdown",
    (event) => {
      if (goal === undefined || goal === "out") return;
      if (!event.composedPath().includes(node)) closeAndSend();
    },
    { signal: listening.signal },
  );
  if (initial.open !== undefined) open(initial.open);

  return {
    update: (next: TrackRowSwipeArgs) => {
      const last = args;
      args = next;
      if (goal === "out") return;
      const isAsked = next.open !== last.open && next.open !== goal;
      if (isAsked) goal = next.open;
      if (isDragging) return;
      const isChanged =
        goal !== undefined &&
        next[goal]?.ids.join(",") !== last[goal]?.ids.join(",");
      if (isAsked || isChanged) resume();
    },
    stop: () => {
      listening.abort();
      follower.stop();
      mover.stop();
      hide();
    },
  };
};

export const TrackRowSwipe = Mount.makeStream(
  "Astryx.TrackRowSwipe",
  { args: TrackRowSwipeArgs },
  (node: HTMLElement, args, changes) =>
    gestureStream(node, args, changes, startRowSwipe),
);
