/**
 * Astryx's `createSwipe`, after Astryx 0.7.35 `Swipe/createSwipe.ts`, as a
 * headless component: a row that a finger slides aside to show actions. `Item`
 * and `ListItem` draw it from their `swipe` prop; use it alone for a row of
 * your own.
 *
 * **Anatomy**
 *
 * | Part | Element |
 * | :-- | :-- |
 * | `root` | `<div>`, `<li>`, `<span>`, `<article>` or `<section>`: the row, which moves |
 * | `cover` | `<div>`: over the row's content, drawn only while `open`. A press on it closes the row |
 * | `panel` | `<div>`: a child of `root`, holds one side's actions |
 * | `action` | `<button>`: in its side's `panel`, the outermost last |
 *
 * `root` gets `--_item-swipe-travel` in pixels, to the right, and `panel` the
 * sizes that `itemSwipe.ts` places the actions with.
 *
 * - A finger or a pen slides the row, not a mouse. A short drag springs back,
 *   and one past half of the actions stays open.
 * - A full swipe performs the outermost action. With two or more on a side it
 *   does so only from the row open on that side.
 * - `behavior: "commit"` never stays open: only the full swipe acts.
 * - A press elsewhere, a scroll from the row, Escape and an action close it.
 * - Every action is a button in the page's tab order all the time. Focus on
 *   one opens its side, for a keyboard and a screen reader, and focus that
 *   leaves it closes it.
 *
 * A mouse alone does not reach the actions: put them in the row's menu too. In
 * a `Drawer` that itself swipes sideways, set `data-swipe-ignore` on the row.
 *
 * Differs from Astryx, which keeps a closed row's actions from the keyboard.
 *
 * Left out: a trackpad's two-finger swipe, which nothing tells from a scroll
 * before it moved the page.
 */

import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Dismissal from "effect/ui/kit/Dismissal";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";

import {
  RowSwipeEvent,
  SWIPE_ACTION_ATTR,
  SWIPE_PANEL_ATTR,
  SwipeSide,
  TrackRowSwipe,
} from "./rowSwipe.ts";

export { SwipeSide } from "./rowSwipe.ts";

export const SwipeActionsAction = Schema.Struct({
  /** Unique in the row. */
  id: Schema.String,
  /** Keeps its tab stop and cannot act. */
  isDisabled: Schema.optional(Schema.Boolean),
  /**
   * The action removes the row. After a full swipe the row then stays out:
   * remove it, or draw it again under another key.
   */
  hasRemoval: Schema.optional(Schema.Boolean),
});
export type SwipeActionsAction = typeof SwipeActionsAction.Type;

export const SwipeActionsProps = Schema.Struct({
  /** On the side the row's text starts from, the outermost last. */
  leading: Schema.optional(Schema.Array(SwipeActionsAction)),
  /** On the other side, the outermost last. */
  trailing: Schema.optional(Schema.Array(SwipeActionsAction)),
  /** `reveal` by default. */
  behavior: Schema.optional(Schema.Literals(["reveal", "commit"])),
});
export type SwipeActionsProps = typeof SwipeActionsProps.Type;

export const SwipeActionsEvents = UiSchema.TaggedEnum({
  Activated: { id: Schema.String },
});
export type SwipeActionsEvents = typeof SwipeActionsEvents.Type;

const SwipeActionsMessage = UiSchema.TaggedEnum({
  Swiped: { event: RowSwipeEvent },
  FocusedPanel: { side: SwipeSide },
  Pressed: { id: Schema.String },
  Dismissed: {},
});

const sideArgs = (actions: readonly SwipeActionsAction[] | undefined) => {
  const outermost = actions?.at(-1);
  if (actions === undefined || outermost === undefined) return undefined;
  return {
    ids: actions.map(({ id }) => id),
    canPerform: outermost.isDisabled !== true,
    hasRemoval: outermost.hasRemoval === true,
  };
};

const actionWith = (props: SwipeActionsProps, id: string) =>
  [...(props.leading ?? []), ...(props.trailing ?? [])].find(
    (action) => action.id === id,
  );

export const SwipeActions = Html.component({
  name: "AstryxSwipeActions",
  props: SwipeActionsProps,
  model: Schema.Struct({ open: Schema.UndefinedOr(SwipeSide) }),
  message: SwipeActionsMessage,
  events: SwipeActionsEvents,
  restore: false,
}).make({
  init: () => ({ open: undefined }),
  update: {
    Swiped: ($, { event }) => {
      switch (event._tag) {
        case "Opened": {
          return $.set({ open: event.side });
        }
        case "Closed": {
          return $.set({ open: undefined });
        }
        case "Performed": {
          const id = $.props[event.side]?.at(-1)?.id;
          const closed = $.set({ open: undefined });
          return id === undefined
            ? closed
            : closed.emit(SwipeActionsEvents.Activated({ id }));
        }
      }
    },
    FocusedPanel: ($, { side }) => $.set({ open: side }),
    Pressed: ($, { id }) => {
      const action = actionWith($.props, id);
      if (action === undefined || action.isDisabled === true) return $.model;
      const activated = SwipeActionsEvents.Activated({ id });
      return action.hasRemoval === true
        ? $.emit(activated)
        : $.set({ open: undefined }).emit(activated);
    },
    Dismissed: ($) => $.set({ open: undefined }),
  },
  parts: (p, model) => {
    const open =
      model.open !== undefined && sideArgs(p.props[model.open]) !== undefined
        ? model.open
        : undefined;
    const panelId = (side: SwipeSide) => p.id("panel", side);
    return {
      /** The side whose actions show. */
      open,
      root: p.part(["div", "li", "span", "article", "section"], (b) =>
        b.onMount(
          TrackRowSwipe({
            open,
            behavior: p.props.behavior ?? "reveal",
            leading: sideArgs(p.props.leading),
            trailing: sideArgs(p.props.trailing),
          }).pipe(Mount.map((event) => SwipeActionsMessage.Swiped({ event }))),
        ),
      ),
      cover: p.part("div", (b) =>
        b
          .attr("aria-hidden", "true")
          .on("click", SwipeActionsMessage.Dismissed())
          .onMount(
            Dismissal.TrackDismissal({
              reasons: ["escape-key", "focus-out"],
              insideSelector: SwipeSide.literals
                .map((side) => `[id=${JSON.stringify(panelId(side))}]`)
                .join(","),
            }).pipe(Mount.map(() => SwipeActionsMessage.Dismissed())),
          ),
      ),
      panel: p.part("div", (b, side: SwipeSide) =>
        b
          .attr("id", panelId(side))
          .attr(SWIPE_PANEL_ATTR, side)
          .on("focusin", SwipeActionsMessage.FocusedPanel({ side })),
      ),
      action: p.part("button", (b, id: string) =>
        b
          .attr("type", "button")
          .attr(SWIPE_ACTION_ATTR, id)
          .attr(
            "aria-disabled",
            actionWith(p.props, id)?.isDisabled === true ? "true" : undefined,
          )
          .on("click", SwipeActionsMessage.Pressed({ id })),
      ),
    };
  },
});
