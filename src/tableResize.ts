// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * The edge between two columns of a `Table` that a drag or the arrow keys
 * move, with the look and widths of Astryx 0.7.35
 * `Table/plugins/columnResize/useTableColumnResize.tsx`.
 *
 * A drag writes each column's width variable on the `<table>`, which the
 * headings, the pinned offsets and the table's minimum width read, so the
 * table does not render until the drag ends. The caller holds the widths it ends with.
 */

import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Queue from "effect/Queue";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";

import { elementOf, withStyleX } from "./internal.ts";
import { LOCALE } from "./locale.ts";
import { columnWidthVariable } from "./tableColumns.ts";

/** Columns the user can resize, Astryx's `useTableColumnResize` config. */
export interface TableColumnResize<M> {
  /** Widths in pixels by column key, over the columns' own `width`s. */
  readonly columnWidths: Readonly<Record<string, number>>;
  /**
   * The message a finished drag or a key press sends, from the widths of
   * every resizable column but the last, which takes the room that is left.
   * Merge them into `columnWidths`.
   */
  readonly onColumnResizeEnd: (widths: Readonly<Record<string, number>>) => M;
  /** The narrowest a column gets; by default its `width`'s own minimum. */
  readonly minWidth?: number | undefined;
  /** The widest a column gets; no limit by default. */
  readonly maxWidth?: number | undefined;
}

/** One resizable column at the start of a drag. */
export interface MeasuredColumn {
  readonly key: string;
  readonly width: number;
  readonly minimum: number;
}

/**
 * The widths after moving the end edge of the column at `index` by `delta`.
 * With `trades`, the next column gives or takes the difference; without it,
 * the last column does, down to its minimum, and then the table grows.
 */
export const resizeColumns = (
  columns: readonly MeasuredColumn[],
  options: {
    readonly index: number;
    readonly delta: number;
    readonly trades: boolean;
    readonly maximum: number;
  },
): readonly number[] => {
  const { index, trades, maximum } = options;
  const widths = columns.map(({ width }) => width);
  const column = columns[index];
  const last = columns.length - 1;
  const giver = columns[trades ? index + 1 : last];
  if (column === undefined || giver === undefined || giver === column)
    return widths;
  const least = Math.min(0, column.minimum - column.width);
  const most = Math.max(0, maximum - column.width);
  const room = Math.max(0, giver.width - giver.minimum);
  const delta = Math.max(
    least,
    Math.min(options.delta, trades ? Math.min(most, room) : most),
  );
  widths[index] = column.width + delta;
  widths[trades ? index + 1 : last] = giver.width - Math.min(delta, room);
  return widths;
};

const HANDLE = "data-resize-handle";
const STEP = 10;
const LARGE_STEP = 50;
const KEYS = new Set(["ArrowLeft", "ArrowRight", "Home", "End"]);

const styles = stylex.create({
  handle: {
    position: "absolute",
    insetInlineEnd: 0,
    top: 0,
    height:
      "calc(var(--table-resize-height, 100%) - var(--table-resize-offset, 0px))",
    width: "8px",
    cursor: "ew-resize",
    zIndex: 1,
    touchAction: "none",
    userSelect: "none",
    "--indicator-color": {
      default: "var(--resize-hint, transparent)",
      ":hover": `var(--resize-hint-gate, ${colorVars["--color-accent"]})`,
      ":focus-visible": colorVars["--color-accent"],
      ":is([data-resizing])": colorVars["--color-accent"],
    },
    "--indicator-width": {
      default: "1px",
      ":is([data-resizing])": "2px",
    },
    "@media (pointer: coarse)": {
      pointerEvents: "none",
    },
    "::after": {
      content: '""',
      position: "absolute",
      insetInlineEnd: 0,
      top: 0,
      bottom: 0,
      width: "var(--indicator-width, 1px)",
      backgroundColor: "var(--indicator-color, transparent)",
      transition: "background-color 150ms ease, width 150ms ease",
    },
  },
});

export const resizeHeaderStyles = stylex.create({
  row: {
    "--resize-hint": {
      default: "transparent",
      "@media (hover: hover)": {
        default: "transparent",
        ":hover": `var(--resize-hint-gate, ${colorVars["--color-border"]})`,
      },
    },
  },
  cell: {
    position: "relative",
    overflow: "visible",
  },
});

const ResizeColumn = Schema.Struct({
  key: Schema.String,
  /** Its place among all of the table's columns. */
  place: Schema.Number,
  minimum: Schema.Number,
  /** Its width while it is not in the page. */
  floor: Schema.Number,
});

const ResizerMessage = UiSchema.TaggedEnum({
  Measured: { width: Schema.Number, windowWidth: Schema.Number },
  Resized: { widths: Schema.Record(Schema.String, Schema.Number) },
});
type ResizerMessage = typeof ResizerMessage.Type;

const ResizerArgs = {
  columnKey: Schema.String,
  /** The table's resizable columns, in order. */
  columns: Schema.Array(ResizeColumn),
  trades: Schema.Boolean,
  maximum: Schema.NullOr(Schema.Number),
};

const MoveEdge = Mount.makeStream(
  "AstryxTable.MoveEdge",
  { args: ResizerArgs },
  (handle: HTMLElement, args, changes) =>
    Stream.callback<ResizerMessage>((queue) =>
      Effect.gen(function* () {
        let current = args;
        yield* changes.pipe(
          Stream.runForEach((next) =>
            Effect.sync(() => {
              current = next;
            }),
          ),
          Effect.forkScoped,
        );
        yield* Effect.acquireRelease(
          Effect.sync(() => {
            const listening = new AbortController();
            const { signal } = listening;
            const cell = handle.closest("th");
            const table = handle.closest("table");
            if (cell === null || table === null)
              return { stop: () => undefined };

            const measure = () => {
              const columns: (MeasuredColumn & { readonly place: number })[] =
                [];
              for (const column of current.columns) {
                const heading = table.querySelector(
                  `:scope > thead > tr > th[data-column-key="${CSS.escape(column.key)}"]`,
                );
                columns.push({
                  ...column,
                  width: heading?.getBoundingClientRect().width ?? column.floor,
                });
              }
              return {
                columns,
                index: columns.findIndex(
                  ({ key }) => key === current.columnKey,
                ),
              };
            };
            type Measure = ReturnType<typeof measure>;
            const widthsAfter = ({ columns, index }: Measure, delta: number) =>
              resizeColumns(columns, {
                index,
                delta,
                trades: current.trades,
                maximum: current.maximum ?? Number.POSITIVE_INFINITY,
              });
            const show = ({ columns }: Measure, widths: readonly number[]) => {
              for (const [index, column] of columns.entries())
                table.style.setProperty(
                  columnWidthVariable(column.place),
                  `${String(widths[index] ?? column.width)}px`,
                );
            };
            const hide = ({ columns }: Measure) => {
              for (const { place } of columns)
                table.style.removeProperty(columnWidthVariable(place));
            };
            let frame = 0;
            const commit = (measured: Measure, widths: readonly number[]) => {
              show(measured, widths);
              Queue.offerUnsafe(
                queue,
                ResizerMessage.Resized({
                  widths: Object.fromEntries(
                    measured.columns
                      .slice(0, -1)
                      .map(({ key }, index) => [key, widths[index] ?? 0]),
                  ),
                }),
              );
              // The widths stay shown until the caller's have been drawn.
              cancelAnimationFrame(frame);
              frame = requestAnimationFrame(() => {
                frame = requestAnimationFrame(() => {
                  hide(measured);
                });
              });
            };
            const direction = () =>
              getComputedStyle(cell).direction === "rtl" ? -1 : 1;

            let cancel: (() => void) | null = null;
            handle.addEventListener(
              "pointerdown",
              (down) => {
                if (down.button !== 0) return;
                down.preventDefault();
                down.stopPropagation();
                cancelAnimationFrame(frame);
                const measured = measure();
                const dragging = new AbortController();
                const deltaOf = (event: PointerEvent) =>
                  (event.clientX - down.clientX) * direction();
                const end = () => {
                  dragging.abort();
                  cancel = null;
                  delete handle.dataset.resizing;
                  table.style.removeProperty("user-select");
                };
                cancel = () => {
                  end();
                  hide(measured);
                };
                const on = { signal: dragging.signal };
                handle.setPointerCapture(down.pointerId);
                handle.dataset.resizing = "true";
                table.style.setProperty("user-select", "none");
                handle.addEventListener(
                  "pointermove",
                  (event) => {
                    show(measured, widthsAfter(measured, deltaOf(event)));
                  },
                  on,
                );
                handle.addEventListener(
                  "pointerup",
                  (event) => {
                    const delta = deltaOf(event);
                    end();
                    if (delta === 0) hide(measured);
                    else commit(measured, widthsAfter(measured, delta));
                  },
                  on,
                );
                handle.addEventListener("pointercancel", () => cancel?.(), on);
                window.addEventListener(
                  "keydown",
                  (event) => {
                    if (event.key !== "Escape") return;
                    event.preventDefault();
                    event.stopPropagation();
                    cancel?.();
                  },
                  { ...on, capture: true },
                );
              },
              { signal },
            );
            handle.addEventListener(
              "keydown",
              (event) => {
                if (!KEYS.has(event.key) || event.altKey || event.metaKey)
                  return;
                const measured = measure();
                const column = measured.columns[measured.index];
                if (column === undefined) return;
                const step = event.shiftKey ? LARGE_STEP : STEP;
                const { maximum } = current;
                const delta =
                  event.key === "ArrowRight"
                    ? step * direction()
                    : event.key === "ArrowLeft"
                      ? -step * direction()
                      : event.key === "Home"
                        ? column.minimum - column.width
                        : event.key === "End" && maximum !== null
                          ? maximum - column.width
                          : undefined;
                if (delta === undefined) return;
                event.preventDefault();
                commit(measured, widthsAfter(measured, delta));
              },
              { signal },
            );
            const resizes = new ResizeObserver(() => {
              Queue.offerUnsafe(
                queue,
                ResizerMessage.Measured({
                  width: Math.round(cell.getBoundingClientRect().width),
                  windowWidth: window.innerWidth,
                }),
              );
            });
            resizes.observe(cell);
            return {
              stop: () => {
                cancel?.();
                cancelAnimationFrame(frame);
                listening.abort();
                resizes.disconnect();
              },
            };
          }),
          ({ stop }) => Effect.sync(stop),
        );
      }),
    ),
);

export const ColumnResizer = Html.component({
  name: "TableColumnResizer",
  props: Schema.Struct({ label: Schema.String, ...ResizerArgs }),
  model: Schema.Struct({
    measured: Schema.NullOr(
      Schema.Struct({ width: Schema.Number, windowWidth: Schema.Number }),
    ),
  }),
  message: ResizerMessage,
  events: UiSchema.TaggedEnum({
    Resized: { widths: Schema.Record(Schema.String, Schema.Number) },
  }),
  restore: false,
}).make({
  init: () => ({ measured: null }),
  update: {
    Measured: ({ model }, { width, windowWidth }) =>
      model.measured?.width === width &&
      model.measured.windowWidth === windowWidth
        ? model
        : { measured: { width, windowWidth } },
    Resized: ($, { widths }) => $.emit({ _tag: "Resized", widths }),
  },
  view: (h, { measured }) => {
    const { label, columnKey, columns, trades, maximum } = h.props;
    const minimum = columns.find(({ key }) => key === columnKey)?.minimum ?? 0;
    const width = measured?.width ?? minimum;
    return withStyleX(elementOf(h, "div"), styles.handle)
      .attr("role", "separator")
      .attr("tabindex", "0")
      .attr(HANDLE, "")
      .attr("aria-label", `Resize column ${label}`)
      .attr("aria-orientation", "vertical")
      .attr("aria-valuenow", String(width))
      .attr("aria-valuemin", String(Math.min(minimum, width)))
      .attr(
        "aria-valuemax",
        String(Math.max(width, maximum ?? measured?.windowWidth ?? width)),
      )
      .attr(
        "aria-valuetext",
        maximum === null
          ? `${width.toLocaleString(LOCALE)} ${width === 1 ? "pixel" : "pixels"}`
          : undefined,
      )
      .onMount(MoveEdge({ columnKey, columns, trades, maximum }));
  },
});

/**
 * Keeps, on the header row, how far down each edge's line runs, and hides the
 * row's hint of its edges while a scroll moves them under a still pointer.
 */
export const TrackEdges = Mount.makeStream(
  "AstryxTable.TrackEdges",
  {},
  (row: HTMLElement) =>
    Stream.callback<never>(() =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const table = row.closest("table");
          const viewport = row.closest("[data-table-viewport]");
          const listening = new AbortController();
          const { signal } = listening;
          const resizes = new ResizeObserver(() => {
            if (table === null) return;
            const box = table.getBoundingClientRect();
            const drops = [
              ...row.querySelectorAll(`:scope > th > [${HANDLE}]`),
            ].map((handle) => handle.getBoundingClientRect().top - box.top);
            row.style.setProperty(
              "--table-resize-height",
              `${String(box.height)}px`,
            );
            row.style.setProperty(
              "--table-resize-offset",
              `${String(Math.max(0, ...drops))}px`,
            );
          });
          if (table !== null) resizes.observe(table);
          viewport?.addEventListener(
            "scroll",
            () => {
              row.style.setProperty("--resize-hint-gate", "transparent");
            },
            { signal, passive: true },
          );
          viewport?.addEventListener(
            "scrollend",
            () => {
              row.style.removeProperty("--resize-hint-gate");
            },
            { signal },
          );
          return () => {
            resizes.disconnect();
            listening.abort();
          };
        }),
        (stop) => Effect.sync(stop),
      ),
    ),
);
