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
  confirmedRest,
  confirmThreshold,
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

export const SwipeActionsAction = Schema.Struct({
  /** Unique in the row. */
  id: Schema.String,
  /** Keeps its tab stop and cannot act. */
  isDisabled: Schema.optional(Schema.Boolean),
  /**
   * The action removes the row. The row slides out, sends the action and stays
   * out: remove it, or draw it again under another key.
   */
  hasRemoval: Schema.optional(Schema.Boolean),
});
export type SwipeActionsAction = typeof SwipeActionsAction.Type;

/** Where a row is, and which action it is there for. */
export const SwipeRow = UiSchema.TaggedEnum({
  Closed: {},
  Open: { side: SwipeSide },
  /** Sliding out for an action, which is sent once the row is out. */
  Leaving: { side: SwipeSide, id: Schema.String },
  /** Out, with its removal sent. */
  Removed: { side: SwipeSide },
});
export type SwipeRow = typeof SwipeRow.Type;

const TrackRowSwipeArgs = Schema.Struct({
  row: SwipeRow,
  behavior: Schema.Literals(["reveal", "commit"]),
  /** The outermost last, as in `trailing`. */
  leading: Schema.Array(SwipeActionsAction),
  trailing: Schema.Array(SwipeActionsAction),
});
type TrackRowSwipeArgs = typeof TrackRowSwipeArgs.Type;

export const RowSwipeEvent = UiSchema.TaggedEnum({
  Opened: { side: SwipeSide },
  Closed: {},
  /** A full swipe was let go for this action. */
  Chosen: { side: SwipeSide, id: Schema.String },
  SlidOut: { side: SwipeSide, id: Schema.String },
});
type RowSwipeEvent = typeof RowSwipeEvent.Type;

export const enabledAction = (
  actions: readonly SwipeActionsAction[],
  id: string,
): SwipeActionsAction | undefined =>
  actions.find((action) => action.id === id && action.isDisabled !== true);

// Past the row's far edge, so no line of the row is left there.
const SLIDE_OUT_OVERSHOOT = 24;
// Astryx 0.7.35 `swipeActions.settle`.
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

const idsOf = (actions: readonly SwipeActionsAction[]) =>
  actions.map(({ id }) => id).join(",");
const openSide = (row: SwipeRow) =>
  row._tag === "Open" ? row.side : undefined;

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
  let leaving: { readonly side: SwipeSide; readonly id: string } | undefined;

  const panelOf = (side: SwipeSide) =>
    node.querySelector<HTMLElement>(`:scope > [${SWIPE_PANEL_ATTR}="${side}"]`);
  const actionsIn = (side: SwipeSide) => [
    ...(panelOf(side)?.querySelectorAll<HTMLElement>(
      `[${SWIPE_ACTION_ATTR}]`,
    ) ?? []),
  ];
  const widthsOf = (side: SwipeSide) =>
    actionsIn(side).map((action) => action.getBoundingClientRect().width);
  const openWidthOf = (widths: readonly number[]) =>
    widths.reduce((sum, width) => sum + width, 0);
  const hasFocusedAction = () =>
    document.activeElement?.closest(`[${SWIPE_PANEL_ATTR}]`)?.parentElement ===
    node;

  const travelOf = (travel: number, confirm: number): number =>
    shown === undefined || !isDragging
      ? travel
      : travel + confirm * Math.max(0, confirmedRest(shown) - travel);

  const mover = makeMover(
    window,
    { travel: 0, confirm: 0 },
    ({ travel, confirm }) => {
      if (shown === undefined) return;
      const moved = Math.max(0, travelOf(travel, confirm));
      node.style.setProperty(TRAVEL, `${String(shown.sign * moved)}px`);
      node.style.setProperty(CONFIRM, String(confirm));
      if (leaving !== undefined && moved >= shown.row) finishLeaving(leaving);
    },
  );

  const sizes = new window.ResizeObserver(() => {
    if (goal === "out" && shown !== undefined) {
      const row = node.offsetWidth;
      if (row === shown.row) return;
      shown = { ...shown, row };
      mover.set({ travel: row + SLIDE_OUT_OVERSHOOT });
      return;
    }
    if (shown === undefined || goal !== shown.side || isDragging) return;
    if (Math.abs(openWidthOf(widthsOf(goal)) - shown.open) > 0.1) open(goal);
  });

  const show = (side: SwipeSide) => {
    const panel = panelOf(side);
    const widths = widthsOf(side);
    const open = openWidthOf(widths);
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
    sizes.disconnect();
    sizes.observe(node);
    for (const action of actionsIn(side)) sizes.observe(action);
  };
  const hide = () => {
    shown = undefined;
    sizes.disconnect();
    node.style.removeProperty(TRAVEL);
    node.style.removeProperty(CONFIRM);
  };

  const moveFocusToRow = () => {
    if (!hasFocusedAction()) return;
    const own = [...node.querySelectorAll<HTMLElement>(FOCUSABLE)].find(
      (element) => element.closest(`[${SWIPE_PANEL_ATTR}]`) === null,
    );
    if (own === undefined && !node.hasAttribute("tabindex")) {
      node.tabIndex = -1;
      node.addEventListener(
        "blur",
        () => {
          node.removeAttribute("tabindex");
        },
        { once: true },
      );
    }
    (own ?? node).focus({ preventScroll: true });
  };

  const close = (velocity?: number) => {
    goal = undefined;
    leaving = undefined;
    moveFocusToRow();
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
  const slideOut = (side: SwipeSide, id: string, velocity?: number) => {
    if (shown?.side !== side) {
      mover.set({ travel: 0, confirm: 0 });
      show(side);
    }
    goal = "out";
    leaving = { side, id };
    mover.play({
      travel: springTo((shown?.row ?? 0) + SLIDE_OUT_OVERSHOOT, SPRING, {
        velocity,
      }),
      confirm: springTo(1, SPRING, { tolerance: 0.001 }),
    });
  };
  const finishLeaving = ({ side, id }: { side: SwipeSide; id: string }) => {
    leaving = undefined;
    send(RowSwipeEvent.SlidOut({ side, id }));
    if (enabledAction(args[side], id)?.hasRemoval !== true) close();
  };
  const resume = () => {
    if (goal === "out") return;
    if (goal === undefined) {
      if (shown !== undefined) close();
    } else open(goal);
  };
  const closeAndSend = (velocity?: number) => {
    const wasOpen = goal !== undefined;
    close(velocity);
    if (wasOpen) send(RowSwipeEvent.Closed());
  };

  const sideFor = ({ x }: Point): SwipeSide | undefined => {
    if (shown !== undefined && mover.at("travel").position > 0)
      return shown.side;
    const isRtl = window.getComputedStyle(node).direction === "rtl";
    const side = x > 0 === isRtl ? "trailing" : "leading";
    return args[side].length === 0 ? undefined : side;
  };

  /** What a full swipe acts with now. */
  const outermostOf = (side: SwipeSide): SwipeActionsAction | undefined => {
    const actions = args[side];
    const outermost = actions.at(-1);
    const canPerform =
      outermost?.isDisabled !== true && (actions.length < 2 || goal === side);
    return canPerform ? outermost : undefined;
  };

  const endDragAtShownTravel = (): number => {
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
    { axis: "x", pointers: ["touch", "pen"] },
    {
      onPress: () => {
        if (goal !== "out") mover.stop();
      },
      onNoDrag: resume,
      onStart: (direction) => {
        if (goal === "out") return "leave";
        const side = sideFor(direction);
        if (side === undefined) return "leave";
        origin = mover.at("travel").position;
        mover.set({ confirm: 0 });
        show(side);
        claimed = direction.x;
        isDragging = true;
        isConfirmed = false;
        wasConfirmed = false;
        return "take";
      },
      onMove: ({ x }) => {
        if (shown === undefined) return;
        const travel = clampTo(origin + shown.sign * (x + claimed), {
          min: 0,
          max: shown.row,
        });
        const confirms =
          travel >= confirmThreshold(shown) &&
          outermostOf(shown.side) !== undefined;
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
        const outermost = outermostOf(side);
        const next = swipeRelease({
          travel: endDragAtShownTravel(),
          velocity,
          isConfirmed: isConfirmed && outermost !== undefined,
          wasConfirmed,
          behavior: args.behavior,
          open: shown.open,
        });
        if (next === "perform" && outermost !== undefined) {
          const { id } = outermost;
          send(RowSwipeEvent.Chosen({ side, id }));
          slideOut(side, id, Math.max(0, velocity));
        } else if (next === "open" && args[side].length > 0) {
          open(side, velocity);
          send(RowSwipeEvent.Opened({ side }));
        } else closeAndSend(velocity);
      },
      onCancel: () => {
        endDragAtShownTravel();
        resume();
      },
    },
  );

  const listening = new AbortController();
  const { signal } = listening;
  const isOpen = () => goal !== undefined && goal !== "out";
  document.addEventListener(
    "pointerdown",
    (event) => {
      if (isOpen() && !event.composedPath().includes(node)) closeAndSend();
    },
    { signal },
  );
  document.addEventListener(
    "scroll",
    ({ target }) => {
      const movesRow = target instanceof window.Node && target.contains(node);
      // With an action focused, the browser may be scrolling to show it.
      if (isOpen() && movesRow && !hasFocusedAction()) closeAndSend();
    },
    // A scroll does not bubble.
    { signal, capture: true, passive: true },
  );
  const initialSide = openSide(initial.row);
  if (initialSide !== undefined) open(initialSide);

  return {
    update: (next: TrackRowSwipeArgs) => {
      const last = args;
      args = next;
      if (goal === "out") {
        if (last.row._tag === "Leaving" && next.row._tag === "Closed") close();
        return;
      }
      if (next.row._tag === "Leaving") {
        const { side, id } = next.row;
        // A swipe slides out by itself; only a pressed removal starts here.
        if (enabledAction(next[side], id)?.hasRemoval === true)
          slideOut(side, id);
        return;
      }
      const side = openSide(next.row);
      const isAsked = side !== openSide(last.row) && side !== goal;
      if (isAsked) goal = side;
      if (isDragging) return;
      const isChanged =
        goal !== undefined && idsOf(next[goal]) !== idsOf(last[goal]);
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
