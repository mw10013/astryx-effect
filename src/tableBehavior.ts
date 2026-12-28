/**
 * What a `Table` does, apart from its look: one tab stop and arrow keys over
 * its rows in grid mode, presses on rows, the scroll region's tab stop and
 * edges, and when to load more rows. The kit has no table, so this follows
 * its shape: the caller owns every value, and the Model holds only focus and
 * measurements.
 *
 * `row` goes on before `VirtualList`'s `item` part. That part's `forward` hook
 * clears the set attributes a treegrid's row carries, and hooks run last set
 * first, so this one puts them back.
 *
 * Grid keys are Astryx 0.7.35's, from
 * `Table/plugins/accessibility/tableAccessibilityGrid.tsx`, with the APG
 * treegrid's Left and Right on rows that open.
 */

import * as Effect from "effect/Effect";
import * as Queue from "effect/Queue";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Html from "effect/ui/html/Html";
import * as HtmlMount from "effect/ui/html/HtmlMount";
import * as ListNavigation from "effect/ui/kit/ListNavigation";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";
import * as Virtualizer from "effect/ui/Virtualizer";

import { belongsToControl, hasTextSelection } from "./tablePress.ts";

const HeldRow = Schema.Struct({
  key: Schema.String,
  level: Schema.Number,
  parentKey: Schema.NullOr(Schema.String),
  /** Its place in its set, `null` on a detail panel. */
  posInSet: Schema.NullOr(Schema.Number),
  setSize: Schema.NullOr(Schema.Number),
  /** Whether the rows under it show, `null` where none can. */
  isExpanded: Schema.NullOr(Schema.Boolean),
});

export const TableMode = Schema.Literals(["table", "grid", "treegrid"]);
export type TableMode = typeof TableMode.Type;

const Move = Schema.Literals([
  "next",
  "previous",
  "first",
  "last",
  "nextPage",
  "previousPage",
  "in",
  "out",
]);
type Move = typeof Move.Type;

const Edges = Schema.Struct({
  overflows: Schema.Boolean,
  overflowsInline: Schema.Boolean,
  isPastStart: Schema.Boolean,
  isBeforeEnd: Schema.Boolean,
});

const TableModel = Schema.Struct({
  hasFocus: Schema.Boolean,
  active: Schema.NullOr(Schema.String),
  /** The active row's place, for the row that takes over when it goes. */
  activeIndex: Schema.Number,
  /** The row that takes the focus once it is in the page. */
  pending: Schema.NullOr(Schema.String),
  scrollTo: Schema.NullOr(Virtualizer.ScrollTo),
  moves: Schema.Number,
  edges: Schema.NullOr(Edges),
  isEndVisible: Schema.Boolean,
  /** How many rows there were at the last load the scroll asked for. */
  loadedAt: Schema.NullOr(Schema.Number),
});

const TableMessage = UiSchema.TaggedEnum({
  ChangedRows: {},
  FocusedRow: { key: Schema.String, index: Schema.Number },
  LeftRows: {},
  StoppedMoving: {},
  PressedKey: { key: Schema.String, move: Move, page: Schema.Number },
  PressedRow: { key: Schema.String, isKeyboard: Schema.Boolean },
  PressedSelect: { key: Schema.String },
  MeasuredEdges: { edges: Edges },
  SawEnd: { isVisible: Schema.Boolean },
  PressedMore: {},
});
type TableMessage = typeof TableMessage.Type;

export const TableEvents = UiSchema.TaggedEnum({
  /** Left or Right on a row that opens, to close or open it. */
  RequestedToggle: { key: Schema.String },
  /** A click on a row outside its controls, or Enter on it. */
  Pressed: { key: Schema.String, isKeyboard: Schema.Boolean },
  /** Space on a row that can be selected. */
  RequestedSelect: { key: Schema.String },
  RequestedMore: {},
});

const ROW = "data-table-row";
const WINDOWED = "data-table-windowed";
const VIEWPORT = "data-table-viewport";

const FOCUSABLE =
  'a[href],button,input:not([type="hidden"]),select,textarea,summary,[contenteditable]:not([contenteditable="false"]),[tabindex]';
const LAYER = "[popover],dialog";

const EDITABLE_ROLES = new Set([
  "textbox",
  "searchbox",
  "combobox",
  "slider",
  "spinbutton",
  "radio",
  "tab",
  "option",
]);
const PRESSED_INPUTS = new Set([
  "button",
  "checkbox",
  "color",
  "file",
  "image",
  "reset",
  "submit",
]);

/** Whether a control takes the arrows, Home and End for itself. */
const isEditable = (control: HTMLElement) =>
  EDITABLE_ROLES.has(control.getAttribute("role") ?? "") ||
  control.isContentEditable ||
  control instanceof HTMLTextAreaElement ||
  control instanceof HTMLSelectElement ||
  (control instanceof HTMLInputElement && !PRESSED_INPUTS.has(control.type));

/** The row of `table` itself that holds `node`, outside the layers it opens. */
const rowOf = (table: Element, node: EventTarget | null) => {
  if (!(node instanceof Element)) return null;
  const row = node.closest<HTMLElement>(`[${ROW}]`);
  if (row === null || row.closest("table") !== table) return null;
  const layer = node.closest(LAYER);
  return layer !== null && row.contains(layer) ? null : row;
};

const keyOf = (row: Element) => row.getAttribute(ROW) ?? "";

const indexOf = (row: HTMLElement) =>
  Number(
    row.dataset.index ??
      (row instanceof HTMLTableRowElement ? row.sectionRowIndex : 0),
  );

const controlsOf = (table: Element, row: Element) =>
  [...row.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (control) =>
      rowOf(table, control) === row &&
      !control.matches(":disabled") &&
      control.checkVisibility(),
  );

const NAVIGATION: Readonly<Record<string, Move>> = {
  ArrowDown: "next",
  ArrowUp: "previous",
  Home: "first",
  End: "last",
  PageDown: "nextPage",
  PageUp: "previousPage",
};

/**
 * Keeps the controls in the table's rows out of the tab order, whoever drew
 * them, and gives back each one's own `tabindex` at the end.
 */
const untabControls = (table: HTMLElement) => {
  const own = new Map<HTMLElement, string | null>();
  const untab = (root: Element) => {
    const candidates = root.matches(FOCUSABLE)
      ? [root, ...root.querySelectorAll(FOCUSABLE)]
      : root.querySelectorAll(FOCUSABLE);
    for (const control of candidates) {
      if (!(control instanceof HTMLElement) || control.hasAttribute(ROW))
        continue;
      const tabindex = control.getAttribute("tabindex");
      if (tabindex === "-1" || rowOf(table, control) === null) continue;
      own.set(control, tabindex);
      control.setAttribute("tabindex", "-1");
    }
  };
  untab(table);
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === "attributes") untab(record.target as Element);
      else
        for (const node of record.addedNodes)
          if (node instanceof Element) untab(node);
    }
    for (const control of own.keys())
      if (!control.isConnected) own.delete(control);
  });
  observer.observe(table, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["tabindex"],
  });
  return () => {
    observer.disconnect();
    for (const [control, tabindex] of own) {
      if (tabindex === null) control.removeAttribute("tabindex");
      else control.setAttribute("tabindex", tabindex);
    }
  };
};

/** Takes the focus of a removed control, which would go to the page. */
const focusViewport = (within: Element) => {
  const viewport = within.closest<HTMLElement>(`[${VIEWPORT}]`);
  if (viewport === null || document.activeElement !== document.body) return;
  if (!viewport.hasAttribute("tabindex")) viewport.tabIndex = -1;
  viewport.focus({ preventScroll: true });
};

/** The message a key on a grid's row sends; `null` once it is handled. */
const pressKey = (
  table: HTMLElement,
  row: HTMLElement,
  event: KeyboardEvent,
): TableMessage | null => {
  const target = event.target as HTMLElement;
  const isOnRow = target === row;
  const controls = controlsOf(table, row);
  const at = controls.indexOf(target);
  const key = keyOf(row);
  const focus = (element: HTMLElement | undefined) => {
    if (element !== undefined) {
      event.preventDefault();
      element.focus();
    }
    return null;
  };
  const move = (to: Move) => {
    const viewport = table.closest(`[${VIEWPORT}]`);
    const height = viewport?.clientHeight ?? window.innerHeight;
    const page = Math.floor(
      Math.min(height, window.innerHeight) / row.offsetHeight,
    );
    event.preventDefault();
    return TableMessage.PressedKey({
      key,
      move: to,
      page: Math.max(1, page - 1),
    });
  };

  if (event.isComposing || event.altKey || event.metaKey) return null;
  if (!isOnRow && event.key === "Escape") return focus(row);
  if (event.key === "Tab") {
    return at !== -1 && controls.some(isEditable)
      ? focus(controls[at + (event.shiftKey ? -1 : 1)])
      : null;
  }
  if (event.shiftKey || (!isOnRow && isEditable(target))) return null;
  if (event.ctrlKey) {
    return event.key === "Home" || event.key === "End"
      ? move(event.key === "Home" ? "first" : "last")
      : null;
  }

  const sideways = ListNavigation.arrowKeys(
    "horizontal",
    getComputedStyle(table).direction === "rtl",
  );
  if (event.key === sideways.next) {
    if (!isOnRow) return focus(controls[at + 1]);
    return row.getAttribute("aria-expanded") === "false"
      ? move("in")
      : focus(controls[0]);
  }
  if (event.key === sideways.previous) {
    return isOnRow ? move("out") : focus(controls[at - 1] ?? row);
  }
  if (!isOnRow && event.key === "Home") return focus(controls[0]);
  if (!isOnRow && event.key === "End") return focus(controls.at(-1));
  if (isOnRow && event.key === "Enter") {
    event.preventDefault();
    return TableMessage.PressedRow({ key, isKeyboard: true });
  }
  if (isOnRow && event.key === " " && row.hasAttribute("aria-selected")) {
    event.preventDefault();
    return TableMessage.PressedSelect({ key });
  }
  const to = NAVIGATION[event.key];
  return to === undefined ? null : move(to);
};

/**
 * Listens on the table itself: Effect UI gives an event only to the innermost
 * element that handles it, and the controls in a row have handlers of their
 * own. It cancels the browser's default at once, which a stream of events is
 * too late for.
 */
const FollowRows = Mount.makeStream(
  "AstryxTable.FollowRows",
  { args: { isGrid: Schema.Boolean } },
  (table: HTMLElement, _args, changes) =>
    changes.pipe(
      Stream.map(({ isGrid }) => isGrid),
      Stream.changes,
      Stream.switchMap((isGrid) =>
        Stream.callback<TableMessage>((queue) =>
          Effect.acquireRelease(
            Effect.sync(() => {
              const listening = new AbortController();
              const { signal } = listening;
              const send = (message: TableMessage | null) => {
                if (message !== null) Queue.offerUnsafe(queue, message);
              };
              table.addEventListener(
                "click",
                (event) => {
                  const row = rowOf(table, event.target);
                  if (
                    row === null ||
                    event.defaultPrevented ||
                    belongsToControl(event.target as Element, row) ||
                    hasTextSelection(row)
                  )
                    return;
                  send(
                    TableMessage.PressedRow({
                      key: keyOf(row),
                      isKeyboard: false,
                    }),
                  );
                },
                { signal },
              );
              if (!isGrid) return { listening, restore: () => undefined };

              table.addEventListener(
                "keydown",
                (event) => {
                  const row = rowOf(table, event.target);
                  if (row !== null && !event.defaultPrevented)
                    send(pressKey(table, row, event));
                },
                { signal },
              );
              table.addEventListener(
                "focusin",
                (event) => {
                  const row = rowOf(table, event.target);
                  if (row !== null)
                    send(
                      TableMessage.FocusedRow({
                        key: keyOf(row),
                        index: indexOf(row),
                      }),
                    );
                },
                { signal },
              );
              table.addEventListener(
                "focusout",
                ({ target, relatedTarget }) => {
                  if (rowOf(table, relatedTarget) !== null) return;
                  // A row that is being removed is still connected here.
                  queueMicrotask(() => {
                    if (!(target instanceof Element)) return;
                    if (target.isConnected) send(TableMessage.LeftRows());
                    else if (table.querySelector(`[${ROW}]`) === null)
                      focusViewport(table);
                  });
                },
                { signal },
              );
              for (const type of ["pointerdown", "wheel", "touchmove"])
                table.addEventListener(
                  type,
                  () => {
                    send(TableMessage.StoppedMoving());
                  },
                  { signal, passive: true },
                );
              return { listening, restore: untabControls(table) };
            }),
            ({ listening, restore }) =>
              Effect.sync(() => {
                listening.abort();
                restore();
              }),
          ),
        ),
      ),
    ),
);

/** Focuses a row, and scrolls to it unless its `VirtualList` does. */
const FocusRow = Mount.make("AstryxTable.FocusRow", {}, (row: HTMLElement) =>
  Effect.sync(() => {
    row.focus({ preventScroll: true });
    const viewport = row.closest(`[${VIEWPORT}]`);
    if (viewport === null) return;
    // The first row alone would leave the header scrolled away.
    if (indexOf(row) === 0) viewport.scrollTop = 0;
    if (viewport.hasAttribute(WINDOWED)) return;
    const { scrollLeft } = viewport;
    row.scrollIntoView({ block: "nearest" });
    viewport.scrollLeft = scrollLeft;
  }).pipe(Effect.andThen(Effect.never)),
);

const edgesOf = (viewport: HTMLElement): typeof Edges.Type => {
  const inline = viewport.scrollWidth - viewport.clientWidth;
  const block = viewport.scrollHeight - viewport.clientHeight;
  const position = Math.abs(viewport.scrollLeft);
  return {
    overflows: inline > 1 || block > 1,
    overflowsInline: inline > 1,
    isPastStart: inline > 1 && position > 1,
    isBeforeEnd: inline > 1 && position < inline - 1,
  };
};

const MeasureEdges = Mount.makeStream(
  "AstryxTable.MeasureEdges",
  {},
  (viewport: HTMLElement) =>
    Stream.callback<typeof Edges.Type>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const measure = () => {
            // A hidden box has no size, and it keeps the edges it had.
            if (viewport.clientWidth === 0) return;
            Queue.offerUnsafe(queue, edgesOf(viewport));
          };
          const resizes = new ResizeObserver(measure);
          resizes.observe(viewport);
          if (viewport.firstElementChild !== null)
            resizes.observe(viewport.firstElementChild);
          viewport.addEventListener("scroll", measure, { passive: true });
          return () => {
            resizes.disconnect();
            viewport.removeEventListener("scroll", measure);
          };
        }),
        (stop) => Effect.sync(stop),
      ),
    ).pipe(
      Stream.changesWith(
        (a, b) =>
          a.overflows === b.overflows &&
          a.overflowsInline === b.overflowsInline &&
          a.isPastStart === b.isPastStart &&
          a.isBeforeEnd === b.isBeforeEnd,
      ),
    ),
);

export const HeldTable = Html.component({
  name: "AstryxTable",
  props: Schema.Struct({
    rows: Schema.Array(HeldRow),
    mode: TableMode,
    isWindowed: Schema.Boolean,
    /** Whether more rows can load now; `false` while they load. */
    canLoadMore: Schema.Boolean,
  }),
  model: TableModel,
  message: TableMessage,
  events: TableEvents,
  restore: false,
}).make({
  init: () => ({
    hasFocus: false,
    active: null,
    activeIndex: 0,
    pending: null,
    scrollTo: null,
    moves: 0,
    edges: null,
    isEndVisible: false,
    loadedAt: null,
  }),
  onPropsChange: () => TableMessage.ChangedRows(),
  update: ($, message) => {
    const { model } = $;
    const { rows, canLoadMore } = $.props;
    const goTo = (index: number) => {
      const at = Math.max(0, Math.min(rows.length - 1, index));
      const row = rows[at];
      if (row === undefined) return model;
      // It has the focus already, so no focus event would end the wait.
      if (model.hasFocus && model.pending === null && model.active === row.key)
        return model;
      const moves = model.moves + 1;
      return {
        ...model,
        active: row.key,
        activeIndex: at,
        pending: row.key,
        moves,
        scrollTo: {
          target: Virtualizer.ScrollTarget.Key({ key: row.key }),
          align: "nearest" as const,
          id: moves,
        },
      };
    };
    const loadMore = (next: typeof TableModel.Type) =>
      next.isEndVisible && canLoadMore && next.loadedAt !== rows.length
        ? $.set({ ...next, loadedAt: rows.length }).emit(
            TableEvents.RequestedMore(),
          )
        : next;

    return TableMessage.match(message, {
      ChangedRows: () => {
        const at = rows.findIndex(({ key }) => key === model.active);
        if (at !== -1) return loadMore({ ...model, activeIndex: at });
        return loadMore(
          model.hasFocus && model.active !== null
            ? goTo(model.activeIndex)
            : { ...model, pending: null },
        );
      },
      FocusedRow: ({ key, index }) => {
        if (model.pending !== null && model.pending !== key) return model;
        // The press that focused the row may have removed it already.
        if (rows.every((row) => row.key !== key))
          return { ...goTo(index), hasFocus: true };
        return {
          ...model,
          hasFocus: true,
          active: key,
          activeIndex: index,
          pending: null,
        };
      },
      LeftRows: () => ({ ...model, hasFocus: false, pending: null }),
      StoppedMoving: () =>
        model.pending === null ? model : { ...model, pending: null },
      PressedKey: ({ key, move, page }) => {
        const from = model.pending ?? key;
        const at = rows.findIndex((row) => row.key === from);
        const row = rows[at];
        if (row === undefined) return model;
        switch (move) {
          case "in": {
            return $.emit(TableEvents.RequestedToggle({ key: from }));
          }
          case "out": {
            if (row.isExpanded === true)
              return $.emit(TableEvents.RequestedToggle({ key: from }));
            const parent = rows.findIndex(
              (candidate) => candidate.key === row.parentKey,
            );
            return parent === -1 ? model : goTo(parent);
          }
          case "next": {
            return goTo(at + 1);
          }
          case "previous": {
            return goTo(at - 1);
          }
          case "first": {
            return goTo(0);
          }
          case "last": {
            return goTo(rows.length - 1);
          }
          case "nextPage": {
            return goTo(at + page);
          }
          case "previousPage": {
            return goTo(at - page);
          }
        }
      },
      PressedRow: ({ key, isKeyboard }) =>
        $.emit(TableEvents.Pressed({ key, isKeyboard })),
      PressedSelect: ({ key }) => $.emit(TableEvents.RequestedSelect({ key })),
      MeasuredEdges: ({ edges }) => ({ ...model, edges }),
      SawEnd: ({ isVisible }) =>
        loadMore({ ...model, isEndVisible: isVisible }),
      PressedMore: () =>
        $.set({ ...model, loadedAt: rows.length }).emit(
          TableEvents.RequestedMore(),
        ),
    });
  },
  parts: (p, { active, pending, scrollTo, edges }) => {
    const { rows, mode, isWindowed } = p.props;
    const isGrid = mode !== "table";
    const isTree = mode === "treegrid";
    const byKey = new Map(rows.map((row) => [row.key, row]));
    const tabStopOf = (mounted: readonly string[]) =>
      active !== null && mounted.includes(active) ? active : mounted[0];
    const tabStop =
      active !== null && byKey.has(active) ? active : rows[0]?.key;
    return {
      /** The kit `VirtualList`'s `scrollTo`, for a row that a key went to. */
      scrollTo: scrollTo ?? undefined,
      overflowsInline: edges?.overflowsInline,
      /** The row to tab to in a windowed table, where the others are gone. */
      tabStopOf,
      viewport: p.part("div", (b) =>
        b
          .attr(VIEWPORT, "")
          .attr(WINDOWED, isWindowed ? "" : undefined)
          .attr("tabindex", edges?.overflows === true ? "0" : undefined)
          .attr(
            "data-scrolled-from-start",
            edges?.isPastStart === true ? "" : undefined,
          )
          .attr(
            "data-scrolled-from-end",
            edges?.isBeforeEnd === true ? "" : undefined,
          )
          .onMount(
            MeasureEdges().pipe(
              Mount.map((measured) =>
                TableMessage.MeasuredEdges({ edges: measured }),
              ),
            ),
          ),
      ),
      table: p.part("table", (b) =>
        b
          .attr("role", isGrid ? mode : undefined)
          .onMount(FollowRows({ isGrid })),
      ),
      row: p.part("tr", (b, key: string, stopAt = tabStop) => {
        const row = byKey.get(key);
        const marked = b.attr(ROW, key);
        if (!isGrid || row === undefined) return marked;
        const stop = marked.attr("tabindex", key === stopAt ? "0" : "-1");
        const placed = isTree
          ? stop.forward((node) =>
              node.attrs({
                "aria-level": String(row.level),
                "aria-posinset": row.posInSet?.toString(),
                "aria-setsize": row.setSize?.toString(),
                "aria-expanded":
                  row.isExpanded === null
                    ? undefined
                    : row.isExpanded
                      ? "true"
                      : "false",
              }),
            )
          : stop;
        return key === pending ? placed.onMount(FocusRow()) : placed;
      }),
      /** Goes after the last row, inside the scroll region. */
      end: p.part("div", (b) =>
        b
          .attr("aria-hidden", "true")
          .onMount(
            HtmlMount.OnScreen({}).pipe(
              Mount.map((isVisible) => TableMessage.SawEnd({ isVisible })),
            ),
          ),
      ),
      more: p.part("button", (b) => b.on("click", TableMessage.PressedMore())),
    };
  },
});
