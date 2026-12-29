/**
 * Arrow keys over a grid of cells the caller draws, such as a palette or a page
 * of dates: Astryx 0.7.35's `useGridFocus` as a headless component. It gives
 * the grid its roles and one tab stop, and the caller gives it the markup:
 *
 * ```ts
 * GridFocus(h, {
 *   props: { cells: colors.map(({ id }) => ({ id })), columns: 6 },
 *   view: (grid) =>
 *     grid.grid(h.div.attr("aria-label", "Color")).children(
 *       Arr.chunksOf(colors, 6).map((row) =>
 *         grid.row(h.div).children(
 *           row.map((color) =>
 *             grid.cell(h.div).children(
 *               grid.item(h.button.children(color.name), color.id),
 *             ),
 *           ),
 *         ),
 *       ),
 *     ),
 * });
 * ```
 *
 * The left and right arrows go on through the ends of rows and follow the
 * grid's direction, up and down keep the column, and Home and End go to the
 * ends of the row, or of the grid with Ctrl or Command. All skip a `disabled`
 * cell, which keeps its place.
 *
 * A move past the first or last cell emits `PassedEdge`. The caller may answer
 * with other cells, such as the next page: when the focused cell is gone, focus
 * enters the new ones from the side the move left by, or else stays in its
 * place. So cells of different pages need different ids. While a page loads, keep
 * the old cells: with none at all, the focus is lost.
 *
 * For a table of data or dates, `VirtualGrid`, `Table` and `Calendar` have
 * their own keys.
 *
 * Left out of `useGridFocus`: its selectors and cell callbacks, since `cells`
 * lists the cells, and `focusCell`, `focusFirst` and `focusLast`.
 */

import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as ListNavigation from "effect/ui/kit/ListNavigation";
import * as Mount from "effect/ui/Mount";
import * as Renderer from "effect/ui/Renderer";
import * as UiSchema from "effect/ui/UiSchema";
import * as View from "effect/ui/View";

import { ReadDirection } from "./focusMounts.ts";
import { type GridCell, gridLanding, gridMove } from "./gridMoves.ts";

export type { GridCell } from "./gridMoves.ts";

const Passed = {
  edge: Schema.Literals(["before", "after"]),
  /** The column the move would land in, from 0. */
  column: Schema.Number,
  /** `cell` for a move along the row, `row` for one up or down. */
  by: Schema.Literals(["cell", "row"]),
};

export const GridFocusEvents = UiSchema.TaggedEnum({
  /** A move past the first or the last cell the keys can reach. */
  PassedEdge: Passed,
  /** Page Up or Page Down, with `hasPageKeys`. */
  PressedPage: {
    direction: Schema.Literals(["previous", "next"]),
    shift: Schema.Boolean,
  },
});
export type GridFocusEvents = typeof GridFocusEvents.Type;

const GridFocusProps = Schema.Struct({
  /** Every cell in reading order, with the disabled ones. */
  cells: Schema.Array(
    Schema.Struct({
      id: Schema.String,
      disabled: Schema.optional(Schema.Boolean),
    }),
  ),
  columns: Schema.Number,
  /** The cell Tab reaches until one takes focus; the first by default. */
  initial: Schema.optional(Schema.String),
  /** Emits `PressedPage`; without it, Page Up and Page Down scroll. */
  hasPageKeys: Schema.optional(Schema.Boolean),
});
export type GridFocusProps = typeof GridFocusProps.Type;

const GridFocusMessage = UiSchema.TaggedEnum({
  PressedGridKey: {
    id: Schema.String,
    key: Schema.String,
    shift: Schema.Boolean,
    whole: Schema.Boolean,
  },
  FocusedCell: { id: Schema.String },
  LeftGrid: {},
  ChangedCells: { isNewPage: Schema.Boolean },
  FoundDirection: { isRtl: Schema.Boolean },
});

const Item = Renderer.ref("AstryxGridFocusItem");

const focusOn = ({ id }: GridCell) =>
  HtmlCommand.Focus.make({ ref: Item.at(id) }).pipe(Command.asNoop);

const isGridKey = (event: Html.KeyPayload, hasPageKeys: boolean) => {
  const isEnd = event.key === "Home" || event.key === "End";
  const whole = isEnd && (event.ctrl || event.meta) && !event.shift;
  return (
    ListNavigation.isKey(
      whole ? { ...event, ctrl: false, meta: false } : event,
    ) ||
    ListNavigation.isKey(event, "horizontal") ||
    (hasPageKeys &&
      (event.key === "PageUp" || event.key === "PageDown") &&
      !event.alt &&
      !event.ctrl &&
      !event.meta)
  );
};

export const GridFocus = Html.component({
  name: "AstryxGridFocus",
  props: GridFocusProps,
  model: Schema.Struct({
    active: Schema.NullOr(Schema.String),
    /** Where `active` is, or was before the cells changed. */
    at: Schema.Number,
    passed: Schema.NullOr(Schema.Struct(Passed)),
    hasFocus: Schema.Boolean,
    isRtl: Schema.Boolean,
  }),
  message: GridFocusMessage,
  events: GridFocusEvents,
  restore: false,
}).make({
  init: () => ({
    active: null,
    at: 0,
    passed: null,
    hasFocus: false,
    isRtl: false,
  }),
  onPropsChange: ({ cells }, previous) => {
    const ids = new Set(cells.map(({ id }) => id));
    return GridFocusMessage.ChangedCells({
      isNewPage: !previous.cells.some(({ id }) => ids.has(id)),
    });
  },
  update: {
    FocusedCell: ($, { id }) =>
      $.evolve({
        active: id,
        at: $.props.cells.findIndex((cell) => cell.id === id),
        passed: null,
        hasFocus: true,
      }),
    LeftGrid: ($) => $.evolve({ hasFocus: false, passed: null }),
    FoundDirection: ($, { isRtl }) => $.evolve({ isRtl }),
    PressedGridKey: ($, { id, key, shift, whole }) => {
      const { cells, columns } = $.props;
      if (key === "PageUp" || key === "PageDown") {
        return $.evolve({ passed: null }).emit(
          GridFocusEvents.PressedPage({
            direction: key === "PageUp" ? "previous" : "next",
            shift,
          }),
        );
      }
      const at = cells.findIndex((cell) => cell.id === id);
      if (at === -1) return $.model;
      const move = gridMove(key, {
        cells,
        columns,
        at,
        isRtl: $.model.isRtl,
        whole,
      });
      const next = $.evolve({ passed: null });
      if (move === undefined) return next;
      if (typeof move === "object") {
        return $.evolve({ passed: move }).emit(
          GridFocusEvents.PassedEdge(move),
        );
      }
      const target = cells[move];
      return target === undefined ? next : next.run(focusOn(target));
    },
    ChangedCells: ($, { isNewPage }) => {
      const { active, at, passed, hasFocus } = $.model;
      const { cells, columns } = $.props;
      const index = cells.findIndex(({ id }) => id === active);
      if (index !== -1) return $.evolve({ at: index });
      if (!hasFocus) return $.model;
      const target =
        cells[gridLanding(cells, columns, at, isNewPage ? passed : null) ?? -1];
      return target === undefined ? $.model : $.run(focusOn(target));
    },
  },
  parts: (p, model) => {
    const { cells, initial, hasPageKeys = false } = p.props;
    const enabled = cells.filter(ListNavigation.available);
    const tabStop = (
      enabled.find(({ id }) => id === model.active) ??
      enabled.find(({ id }) => id === initial) ??
      enabled[0]
    )?.id;
    const disabled = new Set(
      cells.filter((cell) => cell.disabled === true).map(({ id }) => id),
    );
    const keys = p.part(["button", "a", "div", "td"], (b, id: string) =>
      b
        .attr("tabindex", id === tabStop ? "0" : "-1")
        .attr("aria-disabled", disabled.has(id) ? "true" : undefined)
        .on("focusin", GridFocusMessage.FocusedCell({ id }))
        .on(
          "keydown",
          (event) =>
            isGridKey(event, hasPageKeys)
              ? GridFocusMessage.PressedGridKey({
                  id,
                  key: event.key,
                  shift: event.shift,
                  whole: event.ctrl || event.meta,
                })
              : undefined,
          { preventDefault: true },
        ),
    );
    // No typed ref fits all four tags, and only a part with tags types its events.
    const focusTarget = p.part((b, id: string) => b.ref(Item.at(id)));
    return {
      /** Around every row; the caller names it with `aria-label`. */
      grid: p.part(["div", "table"], (b) =>
        b
          .attr("role", "grid")
          .on("focusout", ({ within }) =>
            within ? undefined : GridFocusMessage.LeftGrid(),
          )
          .onMount(
            ReadDirection().pipe(
              Mount.map((isRtl) => GridFocusMessage.FoundDirection({ isRtl })),
            ),
          ),
      ),
      row: p.part(["div", "tr"], (b) => b.attr("role", "row")),
      cell: p.part(["div", "td"], (b) => b.attr("role", "gridcell")),
      /** What takes focus for a cell: a control in it, or the cell itself. */
      item: View.wrapPart(
        keys,
        <B extends View.PartTarget<"button" | "a" | "div" | "td">>(
          element: B,
          id: string,
        ): ReturnType<B["attr"]> => focusTarget(keys(element, id), id),
      ),
    };
  },
});
