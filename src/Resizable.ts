/**
 * A controlled window splitter: the separator between two regions, which the
 * user drags or moves with the keys to resize one of them. Effect UI's kit has
 * none, so this is one in its style. The caller's Model holds the region's
 * size and passes it as `size`; the component asks for the next one. It keeps
 * only the drag and what it measured.
 *
 * **Anatomy**
 *
 * | Part     | Element                                                   |
 * | :------- | :-------------------------------------------------------- |
 * | `handle` | a `<div>` between the regions, `role="separator"`           |
 *
 * The handle takes the pointer anywhere inside it, so a wider grab zone is its
 * child. Give what takes the press `touch-action: none`. The caller names the
 * handle and sizes the region with `regionSize`. The region is the element
 * right before the handle, or right after it with `reversed`.
 *
 * **Data attributes**
 *
 * - `data-resizing`: present while a pointer drags the handle
 *
 * **Keyboard**
 *
 * - The arrows move the separator by 10 pixels, and Shift with an arrow by 50.
 *   Right and Down grow the region, and with `reversed` Left and Up do. Right
 *   and Left swap in a right-to-left layout, and so do Down and Up on a
 *   horizontal region. With `snaps`, an arrow goes to the next snap, and with
 *   Shift to the one after it.
 * - Home and End go to the minimum and to `maxSize`.
 * - Enter collapses a `collapsible` region, or expands it to the size it had.
 *   On a collapsed one, the arrow that grows it expands it a step above its
 *   minimum.
 *
 * Keys with Alt, Ctrl or Meta are left to the browser. The handle follows the
 * nearest `DirectionProvider` above it or, without one, its CSS `direction`.
 *
 * **Pointer**
 *
 * A drag keeps the pointer until it is released, over an iframe too. A
 * `collapsible` region collapses when it is let go below `collapsedSize`, or
 * flicked there, and a drag from collapsed expands it past the same size. A
 * double-click does what Enter does.
 *
 * **Events**
 *
 * `Resized` asks for each size of a drag and for each key's. `Committed` has
 * the size once the user is done, for an app that stores it. `Toggled` asks to
 * collapse or expand. The size stays in the caller's Model while the region is
 * collapsed, so it expands to the size it had.
 *
 * When the region collapses with focus inside it, focus moves to the handle.
 */

import * as Effect from "effect/Effect";
import * as Queue from "effect/Queue";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Html from "effect/ui/html/Html";
import * as HtmlMount from "effect/ui/html/HtmlMount";
import * as DirectionProvider from "effect/ui/kit/DirectionProvider";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";

import {
  isRegionCollapsed,
  regionPixels,
  type RegionPixels,
  ResizableRegion,
  restingSize,
} from "./resizableRegion.ts";

/**
 * A region, and how its handle sits: `reversed` for a region after its
 * handle, such as an end panel; `collapsedText` for what a screen reader reads
 * in place of a collapsed region's size, "Collapsed" by default.
 */
export const ResizableProps = Schema.Struct({
  ...ResizableRegion.fields,
  reversed: Schema.optional(Schema.Boolean),
  disabled: Schema.optional(Schema.Boolean),
  collapsedText: Schema.optional(Schema.String),
});
export type ResizableProps = typeof ResizableProps.Type;

export const ResizableEvents = UiSchema.TaggedEnum({
  Resized: { size: Schema.Number },
  Committed: { size: Schema.Number },
  Toggled: { collapsed: Schema.Boolean },
});
export type ResizableEvents = typeof ResizableEvents.Type;

const KEYS = [
  "ArrowRight",
  "ArrowDown",
  "ArrowLeft",
  "ArrowUp",
  "Home",
  "End",
  "Enter",
] as const;
const Key = Schema.Literals(KEYS);
const isKey = Schema.is(Key);

const ResizableMessage = UiSchema.TaggedEnum({
  MeasuredBasis: { basis: Schema.Number },
  PressedHandle: {},
  /** `delta`: how far the drag has grown the region, in pixels. */
  DraggedHandle: { delta: Schema.Number },
  /** `velocity`: how fast it grew the region at the end, in pixels a second. */
  ReleasedHandle: { velocity: Schema.Number },
  CancelledDrag: {},
  PressedKey: { key: Key, shift: Schema.Boolean, rtl: Schema.Boolean },
  DoubleClicked: {},
});
type ResizableMessage = typeof ResizableMessage.Type;

const ResizableModel = Schema.Struct({
  basis: Schema.NullOr(Schema.Number),
  drag: Schema.NullOr(
    Schema.Struct({
      from: Schema.Number,
      /** Where the pointer is, past the region's bounds too. */
      at: Schema.Number,
      /** The expanded size before the drag, which a collapse goes back to. */
      before: Schema.Number,
      moved: Schema.NullOr(Schema.Number),
    }),
  ),
});

const KEYBOARD_STEP = 10;
const KEYBOARD_LARGE_STEP = 50;
/** The seconds of its velocity a flick coasts, as iOS scrolling does. */
const COAST = 0.499;
/** A pointer that rests this many milliseconds before its release is no flick. */
const STILLNESS = 40;

const TrackHandleArgs = Schema.Struct({
  vertical: Schema.Boolean,
  reversed: Schema.Boolean,
  disabled: Schema.Boolean,
  collapsible: Schema.Boolean,
  collapsed: Schema.Boolean,
  basis: Schema.Literals(["viewport", "container"]),
  /** The `DirectionProvider`'s direction, or `null` to read the CSS one. */
  rtl: Schema.NullOr(Schema.Boolean),
});
type TrackHandleArgs = typeof TrackHandleArgs.Type;

const extentOf = (handle: HTMLElement, args: TrackHandleArgs) => {
  const { basis, vertical } = args;
  const view = handle.ownerDocument.defaultView ?? window;
  return basis === "container" && handle.parentElement !== null
    ? HtmlMount.size(handle.parentElement).pipe(
        Stream.map(({ width, height }) => (vertical ? height : width)),
      )
    : Stream.concat(
        Stream.succeed(null),
        Stream.fromEventListener<Event>(view, "resize"),
      ).pipe(Stream.map(() => (vertical ? view.innerHeight : view.innerWidth)));
};

/** The styles each held body had, and how many drags hold it. */
const heldPages = new WeakMap<
  HTMLElement,
  { readonly cursor: string; readonly userSelect: string; holds: number }
>();

/**
 * Holds the resize cursor and keeps text unselected over the whole page, until
 * the last of the drags that hold it ends.
 */
const holdPage = (body: HTMLElement, vertical: boolean) => {
  const { cursor, userSelect } = body.style;
  const held = heldPages.get(body) ?? { cursor, userSelect, holds: 0 };
  heldPages.set(body, held);
  held.holds += 1;
  body.style.cursor = vertical ? "row-resize" : "col-resize";
  body.style.userSelect = "none";
  return () => {
    held.holds -= 1;
    if (held.holds > 0) return;
    heldPages.delete(body);
    body.style.cursor = held.cursor;
    body.style.userSelect = held.userSelect;
  };
};

interface Drag {
  readonly pointer: number;
  readonly start: number;
  readonly sign: number;
  readonly vertical: boolean;
  readonly letGo: () => void;
  samples: readonly { readonly at: number; readonly time: number }[];
}

/**
 * The pointer and the keys on the handle, its listeners synchronous so they
 * can cancel the browser's default, and focus out of a region that collapses.
 */
const inputOf = (
  handle: HTMLElement,
  args: TrackHandleArgs,
  changes: Stream.Stream<TrackHandleArgs>,
) =>
  Stream.callback<ResizableMessage>((queue) =>
    Effect.gen(function* () {
      const { ownerDocument: document } = handle;
      let latest = args;
      let drag: Drag | null = null;
      let lastFocused: Element | null = null;
      const send = (message: ResizableMessage) => {
        Queue.offerUnsafe(queue, message);
      };
      const isRtl = () =>
        latest.rtl ?? getComputedStyle(handle).direction === "rtl";
      const along = (
        event: PointerEvent,
        { vertical }: { vertical: boolean },
      ) => (vertical ? event.clientY : event.clientX);
      const end = () => {
        const ended = drag;
        drag = null;
        ended?.letGo();
        return ended;
      };
      const cancel = () => {
        if (end() !== null) send(ResizableMessage.CancelledDrag());
      };

      const onDown = (event: PointerEvent) => {
        if (latest.disabled || drag !== null || event.button !== 0) return;
        event.preventDefault();
        const { vertical, reversed } = latest;
        const { pointerId } = event;
        handle.setPointerCapture(pointerId);
        const release = holdPage(document.body, vertical);
        const start = along(event, latest);
        drag = {
          pointer: pointerId,
          start,
          sign: (!vertical && isRtl() ? -1 : 1) * (reversed ? -1 : 1),
          vertical,
          letGo: () => {
            release();
            if (handle.hasPointerCapture(pointerId)) {
              handle.releasePointerCapture(pointerId);
            }
          },
          samples: [{ at: start, time: event.timeStamp }],
        };
        send(ResizableMessage.PressedHandle());
      };
      const onMove = (event: PointerEvent) => {
        if (drag?.pointer !== event.pointerId) return;
        const at = along(event, drag);
        drag.samples = [
          ...drag.samples.filter(
            ({ time }) => event.timeStamp - time <= STILLNESS,
          ),
          { at, time: event.timeStamp },
        ];
        send(
          ResizableMessage.DraggedHandle({
            delta: (at - drag.start) * drag.sign,
          }),
        );
      };
      const onUp = (event: PointerEvent) => {
        if (drag?.pointer !== event.pointerId) return;
        const { samples, sign } = drag;
        end();
        const recent = samples.filter(
          ({ time }) => event.timeStamp - time <= STILLNESS,
        );
        const [first] = recent;
        const last = recent.at(-1);
        const elapsed = (last?.time ?? 0) - (first?.time ?? 0);
        const moved = (last?.at ?? 0) - (first?.at ?? 0);
        send(
          ResizableMessage.ReleasedHandle({
            velocity: elapsed > 0 ? ((moved * sign) / elapsed) * 1000 : 0,
          }),
        );
      };
      const onLost = (event: PointerEvent) => {
        if (drag?.pointer === event.pointerId) cancel();
      };
      const onKey = (event: KeyboardEvent) => {
        const { key, shiftKey: shift } = event;
        if (
          latest.disabled ||
          event.target !== handle ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey ||
          !isKey(key) ||
          (shift && !key.startsWith("Arrow")) ||
          (key === "Enter" && !latest.collapsible)
        ) {
          return;
        }
        event.preventDefault();
        send(ResizableMessage.PressedKey({ key, shift, rtl: isRtl() }));
      };
      const onDoubleClick = () => {
        if (!latest.disabled) send(ResizableMessage.DoubleClicked());
      };
      const onFocusIn = (event: FocusEvent) => {
        lastFocused = event.target as Element | null;
      };
      // A focus the user gave up, not one the browser took from an element
      // that turned inert or hidden.
      const onFocusOut = (event: FocusEvent) => {
        if (
          event.relatedTarget === null &&
          lastFocused?.closest("[inert]") === null &&
          lastFocused.checkVisibility()
        ) {
          lastFocused = null;
        }
      };

      // By the time a collapse arrives here, the browser may have dropped
      // focus from a region that turned inert to the body.
      const takeFocus = () => {
        const region = latest.reversed
          ? handle.nextElementSibling
          : handle.previousElementSibling;
        const { activeElement } = document;
        const focused =
          activeElement === null || activeElement === document.body
            ? lastFocused
            : activeElement;
        if (region !== null && region.contains(focused)) handle.focus();
      };

      yield* Effect.acquireRelease(
        Effect.sync(() => {
          const listening = new AbortController();
          const { signal } = listening;
          handle.addEventListener("pointerdown", onDown, { signal });
          handle.addEventListener("pointermove", onMove, { signal });
          handle.addEventListener("pointerup", onUp, { signal });
          handle.addEventListener("pointercancel", onLost, { signal });
          handle.addEventListener("lostpointercapture", onLost, { signal });
          handle.addEventListener("keydown", onKey, { signal });
          handle.addEventListener("dblclick", onDoubleClick, { signal });
          document.addEventListener("focusin", onFocusIn, { signal });
          document.addEventListener("focusout", onFocusOut, { signal });
          return listening;
        }),
        (listening) =>
          Effect.sync(() => {
            listening.abort();
            end();
          }),
      );
      yield* Stream.runForEach(changes, (next) =>
        Effect.sync(() => {
          const collapses = next.collapsed && !latest.collapsed;
          latest = next;
          if (next.disabled) cancel();
          if (collapses) takeFocus();
        }),
      ).pipe(Effect.forkScoped);
    }),
  );

const TrackHandle = Mount.makeStream(
  "Resizable.TrackHandle",
  { args: TrackHandleArgs.fields },
  (handle: HTMLElement, args, changes) =>
    Stream.merge(
      inputOf(handle, args, changes),
      changes.pipe(
        Stream.changesWith(
          (a, b) => a.basis === b.basis && a.vertical === b.vertical,
        ),
        Stream.switchMap((next) => extentOf(handle, next)),
        Stream.map((basis) => ResizableMessage.MeasuredBasis({ basis })),
      ),
    ),
);

/** The snap `count` points from the region's size, or the last one that way. */
const snapAhead = (
  region: ResizableRegion,
  pixels: RegionPixels,
  grows: boolean,
  count: number,
) => {
  const ahead = [
    ...new Set(
      (region.snaps ?? []).map((snap) =>
        Math.min(pixels.max, Math.max(pixels.min, snap)),
      ),
    ),
  ]
    .filter((snap) => (grows ? snap > pixels.expanded : snap < pixels.expanded))
    .toSorted((a, b) => (grows ? a - b : b - a));
  return ahead[Math.min(count, ahead.length) - 1] ?? pixels.expanded;
};

/** Where a key puts the separator, or `undefined` where it does nothing. */
const keyTarget = (
  props: ResizableProps,
  pixels: RegionPixels,
  { key, shift, rtl }: { key: typeof Key.Type; shift: boolean; rtl: boolean },
): number | undefined => {
  if (key === "Home") return pixels.min;
  if (key === "End") {
    return Number.isFinite(pixels.max) ? pixels.max : undefined;
  }
  const forward = key === "ArrowRight" || key === "ArrowDown";
  const swaps =
    (props.direction !== "vertical" && rtl) !== (props.reversed === true);
  const grows = forward !== swaps;
  const step = shift ? KEYBOARD_LARGE_STEP : KEYBOARD_STEP;
  if (isRegionCollapsed(props)) {
    return grows
      ? Math.max(pixels.min + step, pixels.collapsedSize)
      : undefined;
  }
  if ((props.snaps ?? []).length > 0) {
    return snapAhead(props, pixels, grows, shift ? 2 : 1);
  }
  return pixels.expanded + (grows ? step : -step);
};

/** Draws the `handle`; see the module's documentation. */
export const Resizable = Html.component({
  name: "Resizable",
  props: ResizableProps,
  model: ResizableModel,
  message: ResizableMessage,
  events: ResizableEvents,
  reads: {
    direction: {
      provider: DirectionProvider.DirectionProvider,
      optional: true,
    },
  },
  restore: false,
}).make({
  init: () => ({ basis: null, drag: null }),
  update: ($, message) => {
    const { model, props } = $;
    const pixels = regionPixels(props, model.basis);
    const collapsed = isRegionCollapsed(props);
    const { collapsible = false } = props;
    const { drag } = model;
    const toggle = () =>
      collapsible && props.disabled !== true
        ? $.emit(ResizableEvents.Toggled({ collapsed: !collapsed }))
        : model;
    /** The events that take the region to `size`, out of its collapse. */
    const resize = (size: number) => [
      ...(collapsed ? [ResizableEvents.Toggled({ collapsed: false })] : []),
      ...(size === pixels.expanded ? [] : [ResizableEvents.Resized({ size })]),
    ];
    return ResizableMessage.match(message, {
      MeasuredBasis: ({ basis }) => $.evolve({ basis }),
      PressedHandle: () => {
        const from = collapsed ? 0 : pixels.expanded;
        return $.evolve({
          drag: { from, at: from, before: pixels.expanded, moved: null },
        });
      },
      DraggedHandle: ({ delta }) => {
        if (drag === null || props.disabled === true) return model;
        const at = Math.round(drag.from + delta);
        if (collapsed && at < pixels.collapsedSize) {
          return $.evolve({ drag: { ...drag, at } });
        }
        const size = restingSize(props, pixels, at);
        const events = resize(size);
        return events.length === 0
          ? $.evolve({ drag: { ...drag, at } })
          : $.evolve({ drag: { ...drag, at, moved: size } }).emit(...events);
      },
      ReleasedHandle: ({ velocity }) => {
        if (drag === null) return model;
        const ended = $.evolve({ drag: null });
        const rest = Math.min(drag.at, drag.at + velocity * COAST);
        if (
          collapsible &&
          !collapsed &&
          drag.at !== drag.from &&
          rest < pixels.collapsedSize
        ) {
          return ended.emit(
            ...(pixels.expanded === drag.before
              ? []
              : [ResizableEvents.Resized({ size: drag.before })]),
            ResizableEvents.Toggled({ collapsed: true }),
          );
        }
        return drag.moved === null
          ? ended
          : ended.emit(ResizableEvents.Committed({ size: drag.moved }));
      },
      CancelledDrag: () => {
        if (drag === null) return model;
        const ended = $.evolve({ drag: null });
        return drag.moved === null
          ? ended
          : ended.emit(ResizableEvents.Committed({ size: drag.moved }));
      },
      PressedKey: (press) => {
        if (press.key === "Enter") return toggle();
        const target = keyTarget(props, pixels, press);
        if (target === undefined || props.disabled === true) return model;
        if (collapsible && target < pixels.collapsedSize) {
          return collapsed
            ? model
            : $.emit(ResizableEvents.Toggled({ collapsed: true }));
        }
        const size = restingSize(props, pixels, target);
        const events = resize(size);
        return events.length === 0
          ? model
          : $.emit(...events, ResizableEvents.Committed({ size }));
      },
      DoubleClicked: toggle,
    });
  },
  parts: (p, model) => {
    const { props } = p;
    const pixels = regionPixels(props, model.basis);
    const collapsed = isRegionCollapsed(props);
    const vertical = props.direction === "vertical";
    const disabled = props.disabled === true;
    const resizing = model.drag !== null && !disabled;
    // A collapsed region's 0 is below the minimum, which ARIA forbids.
    const now = collapsed ? pixels.min : pixels.expanded;
    const max = Number.isFinite(pixels.max)
      ? pixels.max
      : model.basis === null
        ? undefined
        : Math.max(model.basis, now);
    const provider = p.reads.direction;
    return {
      /** The region's size in pixels, `0` while it is collapsed. */
      size: collapsed ? 0 : pixels.expanded,
      collapsed,
      resizing,
      handle: p.part("div", (b) =>
        b
          .attrs({
            role: "separator",
            tabindex: "0",
            "aria-orientation": vertical ? "horizontal" : "vertical",
            "aria-valuenow": String(now),
            "aria-valuemin": String(pixels.min),
            "aria-valuemax": max === undefined ? undefined : String(max),
            "aria-valuetext": collapsed
              ? (props.collapsedText ?? "Collapsed")
              : undefined,
            "aria-disabled": disabled ? "true" : undefined,
            "data-resizing": resizing ? "" : undefined,
          })
          .onMount(
            TrackHandle({
              vertical,
              reversed: props.reversed === true,
              disabled,
              collapsible: props.collapsible === true,
              collapsed,
              basis: props.basis ?? "viewport",
              rtl: provider === undefined ? null : provider.direction === "rtl",
            }),
          ),
      ),
    };
  },
});
