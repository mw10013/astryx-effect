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
 * `root` gets `--_item-swipe-travel` (pixels, to the right) and
 * `--_item-swipe-confirm` (0 to 1); `panel` gets its sizes.
 *
 * - A finger or a pen slides the row, not a mouse. A short drag springs back,
 *   and one past half of the actions stays open.
 * - A full swipe performs the outermost action. With two or more on a side it
 *   does so only from the row open on that side.
 * - `behavior: "commit"`: a swipe never leaves the row open; it performs or
 *   springs back. Focus still opens it.
 * - An action with `hasRemoval` slides the row out first, however it was
 *   chosen, and is sent once. The row then stays out, inert.
 * - A press elsewhere, a scroll of what the row is in, Escape and an action
 *   close it.
 * - Every action is a button in the page's tab order all the time. Focus on
 *   one opens its side, for a keyboard and a screen reader, and focus that
 *   leaves it closes it.
 *
 * A mouse alone does not reach the actions: put them in the row's menu too.
 *
 * A row with actions has `data-swipe-ignore="x"`, so a `Drawer` or a pan around
 * it takes no sideways drag that starts on it.
 *
 * Differs from Astryx, which keeps a closed row's actions from the keyboard.
 *
 * Left out: a trackpad's two-finger swipe. A browser reports it as a mouse
 * wheel's `wheel` events, with no contact and no lift, so Astryx infers the
 * device from the deprecated `wheelDelta` and the lift from shrinking deltas,
 * and a wrong guess here would delete a row.
 */

import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Dismissal from "effect/ui/kit/Dismissal";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";

import {
  enabledAction,
  RowSwipeEvent,
  SWIPE_ACTION_ATTR,
  SWIPE_PANEL_ATTR,
  SwipeActionsAction,
  SwipeRow,
  SwipeSide,
  TrackRowSwipe,
} from "./rowSwipe.ts";

export { SwipeActionsAction, SwipeSide } from "./rowSwipe.ts";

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
  ChangedActions: {},
});

const { Closed, Open, Leaving, Removed } = SwipeRow;

const isChosen = ({ _tag }: SwipeRow) =>
  _tag === "Leaving" || _tag === "Removed";

/** `row`, or closed when `props` no longer have the actions it is there for. */
const withActions = (props: SwipeActionsProps, row: SwipeRow): SwipeRow => {
  const isBacked =
    row._tag === "Open"
      ? (props[row.side] ?? []).length > 0
      : row._tag !== "Leaving" ||
        enabledAction(props[row.side] ?? [], row.id) !== undefined;
  return isBacked ? row : Closed();
};

const sideWith = (
  props: SwipeActionsProps,
  id: string,
): SwipeSide | undefined =>
  SwipeSide.literals.find(
    (side) => enabledAction(props[side] ?? [], id) !== undefined,
  );

export const SwipeActions = Html.component({
  name: "AstryxSwipeActions",
  props: SwipeActionsProps,
  model: Schema.Struct({ row: SwipeRow }),
  message: SwipeActionsMessage,
  events: SwipeActionsEvents,
  restore: false,
}).make({
  init: () => ({ row: Closed() }),
  onPropsChange: () => SwipeActionsMessage.ChangedActions(),
  update: {
    ChangedActions: ($) => $.set({ row: withActions($.props, $.model.row) }),
    Swiped: ($, { event }) => {
      const { props, model } = $;
      switch (event._tag) {
        case "Opened": {
          return $.set({ row: withActions(props, Open({ side: event.side })) });
        }
        case "Closed": {
          return $.set({ row: Closed() });
        }
        case "Chosen": {
          const { side, id } = event;
          return $.set({ row: withActions(props, Leaving({ side, id })) });
        }
        case "SlidOut": {
          const { side, id } = event;
          const action = enabledAction(props[side] ?? [], id);
          if (action === undefined || model.row._tag !== "Leaving")
            return $.set({ row: Closed() });
          return $.set({
            row: action.hasRemoval === true ? Removed({ side }) : Closed(),
          }).emit(SwipeActionsEvents.Activated({ id }));
        }
      }
    },
    FocusedPanel: ($, { side }) =>
      isChosen($.model.row) ? $.model : $.set({ row: Open({ side }) }),
    Pressed: ($, { id }) => {
      const side = sideWith($.props, id);
      if (side === undefined || isChosen($.model.row)) return $.model;
      const action = enabledAction($.props[side] ?? [], id);
      return action?.hasRemoval === true
        ? $.set({ row: Leaving({ side, id }) })
        : $.set({ row: Closed() }).emit(SwipeActionsEvents.Activated({ id }));
    },
    Dismissed: ($) =>
      isChosen($.model.row) ? $.model : $.set({ row: Closed() }),
  },
  parts: (p, model) => {
    const { row } = model;
    const { behavior = "reveal", leading = [], trailing = [] } = p.props;
    const panelId = (side: SwipeSide) => p.id("panel", side);
    return {
      /** The side whose actions show. */
      open: row._tag === "Closed" ? undefined : row.side,
      root: p.part(["div", "li", "span", "article", "section"], (b) =>
        b
          .attr(
            "data-swipe-ignore",
            leading.length + trailing.length > 0 ? "x" : undefined,
          )
          .attr("inert", row._tag === "Removed" ? "" : undefined)
          .onMount(
            TrackRowSwipe({ row, behavior, leading, trailing }).pipe(
              Mount.map((event) => SwipeActionsMessage.Swiped({ event })),
            ),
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
            [...leading, ...trailing].some(
              (action) => action.id === id && action.isDisabled === true,
            )
              ? "true"
              : undefined,
          )
          .on("click", SwipeActionsMessage.Pressed({ id })),
      ),
    };
  },
});
