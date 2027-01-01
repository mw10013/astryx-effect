/**
 * What a `Table` does, apart from its look: one tab stop and arrow keys over
 * its rows in grid mode, presses on rows, and the scroll region's tab stop
 * and edges. The caller owns every value, and the Model holds only focus and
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
import * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as HtmlMount from "effect/ui/html/HtmlMount";
import * as ListNavigation from "effect/ui/kit/ListNavigation";
import * as Positioning from "effect/ui/kit/Positioning";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";
import * as Virtualizer from "effect/ui/Virtualizer";

import { mountedColumns } from "./tableColumns.ts";
import { belongsToControl, hasTextSelection } from "./tablePress.ts";

const HeldRow = Schema.Struct({
  key: Schema.String,
  level: Schema.Number,
  parentKey: Schema.NullOr(Schema.String),
  posInSet: Schema.NullOr(Schema.Number),
  setSize: Schema.NullOr(Schema.Number),
  isExpanded: Schema.NullOr(Schema.Boolean),
});

export const ColumnWindow = Schema.Struct({
  keys: Schema.Array(Schema.String),
  /** Each column's width while the table overflows, in pixels. */
  floors: Schema.Array(Schema.Number),
  pinned: Schema.Tuple([Schema.Number, Schema.Number]),
});
export type ColumnWindow = typeof ColumnWindow.Type;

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

const ColumnView = Schema.Struct({
  scrolled: Schema.Number,
  width: Schema.Number,
});

/** `anchor` is the box a menu opened by a key goes under. */
const MenuTarget = Schema.Struct({
  key: Schema.String,
  anchor: Schema.NullOr(Positioning.Rect),
});

const TableModel = Schema.Struct({
  hasFocus: Schema.Boolean,
  active: Schema.NullOr(Schema.String),
  activeIndex: Schema.Number,
  pending: Schema.NullOr(Schema.String),
  scrollTo: Schema.NullOr(Virtualizer.ScrollTo),
  moves: Schema.Number,
  edges: Schema.NullOr(Edges),
  /** The rows there were when their end was last in view, `null` out of it. */
  endSeenAt: Schema.NullOr(Schema.String),
  /** The rows there were at the last load. */
  loadedAt: Schema.NullOr(Schema.String),
  columnView: Schema.NullOr(ColumnView),
  focusedColumn: Schema.NullOr(Schema.String),
  menuTarget: Schema.NullOr(MenuTarget),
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
  SawEnd: { at: Schema.NullOr(Schema.String) },
  ScrolledColumns: { view: ColumnView },
  FocusedColumn: { key: Schema.NullOr(Schema.String) },
  AimedMenu: { target: MenuTarget },
});
type TableMessage = typeof TableMessage.Type;

export const TableEvents = UiSchema.TaggedEnum({
  RequestedToggle: { key: Schema.String },
  Pressed: { key: Schema.String, isKeyboard: Schema.Boolean },
  RequestedSelect: { key: Schema.String },
  RequestedMore: {},
});

const ROW = "data-table-row";
const WINDOWED = "data-table-windowed";
const VIEWPORT = "data-table-viewport";
const COLUMN = "data-column-key";
export const ROW_MENU = "data-table-row-menu";
export const LOAD_MORE = "data-table-load-more";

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

const ownsArrowKeys = (control: HTMLElement) =>
  EDITABLE_ROLES.has(control.getAttribute("role") ?? "") ||
  control.isContentEditable ||
  control instanceof HTMLTextAreaElement ||
  control instanceof HTMLSelectElement ||
  (control instanceof HTMLInputElement && !PRESSED_INPUTS.has(control.type));

const ownRowOf = (table: Element, node: EventTarget | null) => {
  if (!(node instanceof Element)) return null;
  const row = node.closest<HTMLElement>(`[${ROW}]`);
  if (row === null || row.closest("table") !== table) return null;
  const layer = node.closest(LAYER);
  return layer !== null && row.contains(layer) ? null : row;
};

const keyOf = (row: Element) => row.getAttribute(ROW) ?? "";

/** Its place among the rows. A closed panel's hidden row is not one of them. */
const indexOf = (row: HTMLElement) =>
  row.dataset.index === undefined
    ? [...(row.parentElement?.children ?? [])]
        .filter((sibling) => sibling.hasAttribute(ROW))
        .indexOf(row)
    : Number(row.dataset.index);

const controlsOf = (table: Element, row: Element) =>
  [...row.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (control) =>
      ownRowOf(table, control) === row &&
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
      if (tabindex === "-1" || ownRowOf(table, control) === null) continue;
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

const recoverLostFocus = (within: Element) => {
  const viewport = within.closest<HTMLElement>(`[${VIEWPORT}]`);
  if (viewport === null || document.activeElement !== document.body) return;
  if (!viewport.hasAttribute("tabindex")) viewport.tabIndex = -1;
  viewport.focus({ preventScroll: true });
};

/** Only Chromium sends a `focusout` for a removed element. */
const onFocusedRemoved = (
  within: HTMLElement,
  signal: AbortSignal,
  removed: (element: Element, viewport: Element | null) => void,
) => {
  let focused: Element | null = null;
  let viewport: Element | null = null;
  const track = (target: EventTarget | null) => {
    focused = target instanceof Element ? target : null;
    viewport = focused?.closest(`[${VIEWPORT}]`) ?? null;
  };
  if (within.contains(document.activeElement)) track(document.activeElement);
  const removals = new MutationObserver(() => {
    if (focused === null || focused.isConnected) return;
    const gone = focused;
    focused = null;
    removed(gone, viewport);
  });
  removals.observe(within, { childList: true, subtree: true });
  signal.addEventListener("abort", () => {
    removals.disconnect();
  });
  within.addEventListener(
    "focusin",
    ({ target }) => {
      track(target);
    },
    { signal },
  );
  within.addEventListener(
    "focusout",
    ({ target }) => {
      // Chromium sends this before it disconnects a removed element.
      queueMicrotask(() => {
        if (focused === target && focused?.isConnected) focused = null;
      });
    },
    { signal },
  );
};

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
    return at !== -1 && controls.some(ownsArrowKeys)
      ? focus(controls[at + (event.shiftKey ? -1 : 1)])
      : null;
  }
  if (event.shiftKey || (!isOnRow && ownsArrowKeys(target))) return null;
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
 * Aims the table's one row menu before the kit's `contextTrigger` opens it, and
 * stops events that are not over a row with a menu. A press or a focus aims
 * first, so the menu has its items when it opens.
 *
 * Effect UI hears events on the document in the capture phase, so only a
 * listener on the window comes before the trigger's.
 */
const aimMenus = (
  table: HTMLElement,
  send: (message: TableMessage) => void,
  signal: AbortSignal,
) => {
  const aimed = (target: EventTarget | null) => {
    const row = ownRowOf(table, target);
    return row?.hasAttribute(ROW_MENU) === true ? row : null;
  };
  const isOwn = ({ target }: Event) =>
    target instanceof Element &&
    table.contains(target) &&
    !table.contains(target.closest("[data-menu-context],[popover]"));
  const aim = (row: HTMLElement, box: Element | null = null) => {
    const rect = box?.getBoundingClientRect();
    send(
      TableMessage.AimedMenu({
        target: {
          key: keyOf(row),
          anchor:
            rect === undefined
              ? null
              : {
                  x: rect.x,
                  y: rect.y,
                  width: rect.width,
                  height: rect.height,
                },
        },
      }),
    );
  };
  for (const type of ["pointerdown", "focusin"])
    table.addEventListener(
      type,
      ({ target }) => {
        const row = aimed(target);
        if (row !== null) aim(row);
      },
      { signal, passive: true },
    );
  table.addEventListener(
    "touchstart",
    (event) => {
      if (aimed(event.target) === null) event.stopPropagation();
    },
    { signal, passive: true },
  );
  window.addEventListener(
    "contextmenu",
    (event) => {
      if (!isOwn(event)) return;
      const row = aimed(event.target);
      if (row === null) event.stopPropagation();
      // The menu key sends one too, with an empty `pointerType`.
      else if (event instanceof PointerEvent && event.pointerType !== "")
        aim(row);
    },
    { signal, capture: true },
  );
  window.addEventListener(
    "keydown",
    (event) => {
      if (
        event.isComposing ||
        !(
          event.key === "ContextMenu" ||
          (event.key === "F10" && event.shiftKey)
        ) ||
        !isOwn(event)
      )
        return;
      const row = aimed(event.target);
      if (row === null) event.stopPropagation();
      else aim(row, event.target as Element);
    },
    { signal, capture: true },
  );
};

/**
 * Listens on the table itself: Effect UI gives an event only to the innermost
 * element that handles it, and the controls in a row have handlers of their
 * own. It cancels the browser's default at once, which a stream of events is
 * too late for.
 */
const FollowRows = Mount.makeStream(
  "AstryxTable.FollowRows",
  { args: { isGrid: Schema.Boolean, hasRowMenus: Schema.Boolean } },
  (table: HTMLElement, _args, changes) =>
    changes.pipe(
      Stream.changesWith(
        (a, b) => a.isGrid === b.isGrid && a.hasRowMenus === b.hasRowMenus,
      ),
      Stream.switchMap(({ isGrid, hasRowMenus }) =>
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
                  const row = ownRowOf(table, event.target);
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
              if (hasRowMenus) aimMenus(table, send, signal);
              if (!isGrid) return { listening, restore: () => undefined };

              table.addEventListener(
                "keydown",
                (event) => {
                  const row = ownRowOf(table, event.target);
                  if (row !== null && !event.defaultPrevented)
                    send(pressKey(table, row, event));
                },
                { signal },
              );
              table.addEventListener(
                "focusin",
                (event) => {
                  const row = ownRowOf(table, event.target);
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
                  if (ownRowOf(table, relatedTarget) !== null) return;
                  // Chromium sends this before it disconnects a removed row.
                  queueMicrotask(() => {
                    if (target instanceof Element && target.isConnected)
                      send(TableMessage.LeftRows());
                  });
                },
                { signal },
              );
              onFocusedRemoved(table, signal, () => {
                if (table.querySelector(`[${ROW}]`) === null)
                  recoverLostFocus(table);
              });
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

const FocusRow = Mount.make("AstryxTable.FocusRow", {}, (row: HTMLElement) =>
  Effect.sync(() => {
    row.focus({ preventScroll: true });
    const viewport = row.closest(`[${VIEWPORT}]`);
    if (viewport === null) return;
    if (indexOf(row) === 0) viewport.scrollTop = 0;
    if (viewport.hasAttribute(WINDOWED)) return;
    const { scrollLeft } = viewport;
    row.scrollIntoView({ block: "nearest" });
    viewport.scrollLeft = scrollLeft;
  }).pipe(Effect.as(Component.noop)),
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

/** The column of `viewport`'s own table that holds `node`. */
const columnOf = (viewport: Element, node: EventTarget | null) => {
  const cells: string[] = [];
  let at = node instanceof Element ? node.closest(`[${COLUMN}]`) : null;
  while (at !== null) {
    if (at.closest(`[${VIEWPORT}]`) === viewport)
      cells.push(at.getAttribute(COLUMN) ?? "");
    at = at.parentElement?.closest(`[${COLUMN}]`) ?? null;
  }
  return cells[0] ?? null;
};

const FollowViewport = Mount.makeStream(
  "AstryxTable.FollowViewport",
  { args: { windowsColumns: Schema.Boolean } },
  (viewport: HTMLElement, _args, changes) =>
    changes.pipe(
      Stream.map(({ windowsColumns }) => windowsColumns),
      Stream.changes,
      Stream.switchMap((windowsColumns) =>
        Stream.callback<TableMessage>((queue) =>
          Effect.acquireRelease(
            Effect.sync(() => {
              const listening = new AbortController();
              const { signal } = listening;
              const send = (message: TableMessage) => {
                Queue.offerUnsafe(queue, message);
              };
              const measure = () => {
                // A hidden box measures 0, and it keeps the edges it had.
                if (viewport.clientWidth === 0) return;
                send(TableMessage.MeasuredEdges({ edges: edgesOf(viewport) }));
                if (windowsColumns)
                  send(
                    TableMessage.ScrolledColumns({
                      view: {
                        scrolled: Math.abs(viewport.scrollLeft),
                        width: viewport.clientWidth,
                      },
                    }),
                  );
              };
              const resizes = new ResizeObserver(measure);
              resizes.observe(viewport);
              if (viewport.firstElementChild !== null)
                resizes.observe(viewport.firstElementChild);
              viewport.addEventListener("scroll", measure, {
                signal,
                passive: true,
              });
              onFocusedRemoved(viewport, signal, (element, from) => {
                if (from === viewport && element.closest(`[${LOAD_MORE}]`))
                  recoverLostFocus(viewport);
              });
              if (windowsColumns) {
                viewport.addEventListener(
                  "focusin",
                  ({ target }) => {
                    send(
                      TableMessage.FocusedColumn({
                        key: columnOf(viewport, target),
                      }),
                    );
                  },
                  { signal },
                );
                viewport.addEventListener(
                  "focusout",
                  ({ relatedTarget }) => {
                    if (relatedTarget === null && !document.hasFocus()) return;
                    if (columnOf(viewport, relatedTarget) === null)
                      send(TableMessage.FocusedColumn({ key: null }));
                  },
                  { signal },
                );
              }
              return () => {
                resizes.disconnect();
                listening.abort();
              };
            }),
            (stop) => Effect.sync(stop),
          ),
        ),
      ),
    ),
);

/** Names the end of the rows; a load that adds none keeps it. */
const endOf = (rows: readonly (typeof HeldRow.Type)[]) =>
  `${String(rows.length)}:${rows.at(-1)?.key ?? ""}`;

const sameTarget = Schema.toEquivalence(Schema.NullOr(MenuTarget));
const sameEdges = Schema.toEquivalence(Schema.NullOr(Edges));

export const HeldTable = Html.component({
  name: "AstryxTable",
  props: Schema.Struct({
    rows: Schema.Array(HeldRow),
    mode: TableMode,
    isWindowed: Schema.Boolean,
    hasMore: Schema.Boolean,
    isLoading: Schema.Boolean,
    columnWindow: Schema.NullOr(ColumnWindow),
    hasRowMenus: Schema.Boolean,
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
    endSeenAt: null,
    loadedAt: null,
    columnView: null,
    focusedColumn: null,
    menuTarget: null,
  }),
  onPropsChange: () => TableMessage.ChangedRows(),
  update: ($, message) => {
    const { model } = $;
    const { rows, hasMore, isLoading, columnWindow } = $.props;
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
    const loadedAt = endOf(rows);
    const loadMore = (next: typeof TableModel.Type) => {
      if (next.loadedAt === loadedAt) return next;
      // The button's loads count too, or a failed one would run again.
      if (isLoading) return { ...next, loadedAt };
      return next.endSeenAt === loadedAt && hasMore
        ? $.set({ ...next, loadedAt }).emit(TableEvents.RequestedMore())
        : // The rows changed since, so an end they come back to may load again.
          { ...next, loadedAt: null };
    };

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
        const at = rows.findIndex((row) => row.key === key);
        if (at === -1) return { ...goTo(index), hasFocus: true };
        return {
          ...model,
          hasFocus: true,
          active: key,
          activeIndex: at,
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
      MeasuredEdges: ({ edges }) =>
        sameEdges(edges, model.edges) ? model : { ...model, edges },
      SawEnd: ({ at }) => loadMore({ ...model, endSeenAt: at }),
      ScrolledColumns: ({ view }) => {
        if (columnWindow === null) return model;
        const mounted = (at: typeof ColumnView.Type) =>
          mountedColumns(columnWindow, at, model.focusedColumn).join(",");
        return model.columnView !== null &&
          mounted(view) === mounted(model.columnView)
          ? model
          : { ...model, columnView: view };
      },
      FocusedColumn: ({ key }) =>
        key === model.focusedColumn ? model : { ...model, focusedColumn: key },
      AimedMenu: ({ target }) =>
        sameTarget(target, model.menuTarget)
          ? model
          : { ...model, menuTarget: target },
    });
  },
  parts: (
    p,
    { active, pending, scrollTo, edges, columnView, focusedColumn, menuTarget },
  ) => {
    const { rows, mode, isWindowed, columnWindow, hasRowMenus } = p.props;
    const isGrid = mode !== "table";
    const isTree = mode === "treegrid";
    const byKey = new Map(rows.map((row) => [row.key, row]));
    const tabStopOf = (mounted: readonly string[]) =>
      active !== null && mounted.includes(active) ? active : mounted[0];
    const tabStop =
      active !== null && byKey.has(active) ? active : rows[0]?.key;
    return {
      scrollTo: scrollTo ?? undefined,
      overflowsInline: edges?.overflowsInline,
      columnView,
      focusedColumn,
      menuTarget,
      tabStopOf,
      /** The `end` part's `key`: a new element says anew if it is in view. */
      endKey: endOf(rows),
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
          .onMount(FollowViewport({ windowsColumns: columnWindow !== null })),
      ),
      table: p.part("table", (b) =>
        b
          .attr("role", isGrid ? mode : undefined)
          .onMount(FollowRows({ isGrid, hasRowMenus })),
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
      end: p.part("div", (b) =>
        b
          .attr("aria-hidden", "true")
          .onMount(
            HtmlMount.OnScreen({}).pipe(
              Mount.map((isVisible) =>
                TableMessage.SawEnd({ at: isVisible ? endOf(rows) : null }),
              ),
            ),
          ),
      ),
    };
  },
});
