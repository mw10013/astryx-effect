// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * What `SortableList` and `SortableGroup` share: a `ListItem` row with a grip
 * handle, the insertion line, the lifted copy and the announcements. The look
 * is Astryx 0.7.35's reorderable `List`, whose styles are copied, since Astryx
 * keeps them private. It hangs on the data attributes the kit writes.
 *
 * Left out: a finger's larger hit band and a row's `swipe`, since the kit
 * takes a row element.
 */

import {
  borderVars,
  colorVars,
  focusVars,
  radiusVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import type * as Component from "effect/ui/Component";
import type * as Html from "effect/ui/html/Html";
import type * as KitSortableGroup from "effect/ui/kit/SortableGroup";
import type * as KitSortableList from "effect/ui/kit/SortableList";
import * as Mount from "effect/ui/Mount";
import * as View from "effect/ui/View";

import { containerReveal } from "./containerReveal.ts";
import { Icon } from "./Icon.ts";
import { elementOf, isRenderable, withStyleX } from "./internal.ts";
import { Kbd } from "./Kbd.ts";
import { hintStyles } from "./keyboardHint.ts";
import { listElement, type ListFrame, listSettings } from "./List.ts";
import { ListItem, type ListItemProps } from "./ListItem.ts";
import { reorderHandle } from "./reorderHandle.stylex.ts";
import { VisuallyHidden } from "./VisuallyHidden.ts";

const GRIP = reorderHandle.grip;
const TARGET_REACH = reorderHandle.targetReach;
const TOUCH_REACH = reorderHandle.touchReach;
const INSET = "var(--_item-inset-inline, 0px)";
const EDGE_GUARD = `max(0px, calc(${TARGET_REACH} - ${INSET}))`;
const TOUCH_EDGE_GUARD = `max(0px, calc(${TOUCH_REACH} - ${INSET}))`;
const COARSE = "@media (pointer: coarse)";
const FORCED_COLORS = "@media (forced-colors: active)";
const PRESSED = ':is([aria-pressed="true"])';
const HANG = `calc(${GRIP} + ${TARGET_REACH})`;
const HANG_GIVE_BACK = `calc(${TARGET_REACH} - ${spacingVars["--spacing-2"]})`;

// Copied from Astryx 0.7.35 `List/ListReorderHandle.tsx`.
const handleStyles = stylex.create({
  handle: {
    position: "relative",
    alignSelf: "center",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    inlineSize: GRIP,
    blockSize: GRIP,
    padding: 0,
    borderWidth: 0,
    borderRadius: 4,
    backgroundColor: "transparent",
    outlineOffset: {
      default: "0",
      ":focus-visible": `calc(${TARGET_REACH} - ${focusVars["--focus-outline-width"]})`,
    },
    isolation: "isolate",
    "::before": {
      content: '""',
      position: "absolute",
      inset: `calc(-1 * ${TARGET_REACH})`,
      zIndex: -1,
      borderRadius: 4,
      backgroundColor: {
        default: null,
        [PRESSED]: {
          default: colorVars["--color-overlay-pressed"],
          [FORCED_COLORS]: "Highlight",
        },
      },
      forcedColorAdjust: { default: null, [PRESSED]: "none" },
    },
    forcedColorAdjust: { default: null, [PRESSED]: "none" },
    color: {
      default: colorVars["--color-icon-secondary"],
      ":disabled": colorVars["--color-icon-disabled"],
      [PRESSED]: {
        default: colorVars["--color-icon-secondary"],
        [FORCED_COLORS]: "HighlightText",
      },
    },
    cursor: {
      default: "grab",
      ":is([data-dragging] *)": "grabbing",
      ":disabled": "default",
    },
    WebkitTapHighlightColor: { default: null, [COARSE]: "transparent" },
  },
  grip: {
    pointerEvents: "none",
  },
  end: {
    marginInlineEnd: { default: EDGE_GUARD, [COARSE]: TOUCH_EDGE_GUARD },
  },
  // Not Astryx's `zIndex`: a pressable row's button covers what precedes it.
  start: {
    marginInlineStart: { default: EDGE_GUARD, [COARSE]: TOUCH_EDGE_GUARD },
    zIndex: 1,
  },
  hangAtStart: {
    marginInlineStart: {
      default: `calc(-1 * ${HANG})`,
      [COARSE]: TOUCH_EDGE_GUARD,
    },
    marginInlineEnd: { default: HANG_GIVE_BACK, [COARSE]: 0 },
    zIndex: 1,
  },
  hangAtEnd: {
    marginInlineStart: { default: HANG_GIVE_BACK, [COARSE]: "auto" },
    marginInlineEnd: {
      default: `calc(-1 * ${HANG})`,
      [COARSE]: TOUCH_EDGE_GUARD,
    },
  },
  reveal: {
    opacity: {
      default: "var(--_reveal-opacity, 1)",
      [PRESSED]: 1,
      ":disabled": "calc(0.5 * var(--_reveal-opacity, 1))",
    },
  },
  dimmed: {
    opacity: { default: 1, ":disabled": 0.5 },
  },
  // A disabled row dims its whole end slot.
  undimmed: {
    opacity: 1,
  },
  afterContent: {
    marginInlineStart: "auto",
  },
  alignStart: {
    alignSelf: "flex-start",
  },
  alignFirstLine: {
    alignSelf: "flex-start",
    marginBlockStart: `calc((${typeScaleVars["--text-body-leading"]} - ${GRIP}) / 2)`,
  },
});

const GUTTER = `calc(${HANG} + ${TARGET_REACH})`;
const PADDED_ROOM = `calc(${GUTTER} - ${spacingVars["--spacing-2"]})`;
const SPACIOUS_ROOM = `calc(${GUTTER} - ${spacingVars["--spacing-3"]})`;
const START_PADDING = "var(--container-padding-inline-start, 0px)";
const END_PADDING = "var(--container-padding-inline-end, 0px)";

// Copied from Astryx 0.7.35 `List/ListReorderHandle.tsx`: the room beside the
// rows for a handle that hangs, taken from the container's padding first.
const gutterStyles = {
  start: stylex.create({
    padded: {
      marginInlineStart: {
        default: `calc(-1 * min(${PADDED_ROOM}, ${START_PADDING}))`,
        [COARSE]: 0,
      },
      paddingInlineStart: { default: PADDED_ROOM, [COARSE]: 0 },
    },
    spacious: {
      marginInlineStart: {
        default: `calc(-1 * min(${SPACIOUS_ROOM}, ${START_PADDING}))`,
        [COARSE]: 0,
      },
      paddingInlineStart: { default: SPACIOUS_ROOM, [COARSE]: 0 },
    },
    flush: {
      marginInlineStart: {
        default: `calc(-1 * min(${GUTTER}, ${START_PADDING}))`,
        [COARSE]: 0,
      },
      paddingInlineStart: { default: GUTTER, [COARSE]: 0 },
    },
  }),
  end: stylex.create({
    padded: {
      marginInlineEnd: {
        default: `calc(-1 * min(${PADDED_ROOM}, ${END_PADDING}))`,
        [COARSE]: 0,
      },
      paddingInlineEnd: { default: PADDED_ROOM, [COARSE]: 0 },
    },
    spacious: {
      marginInlineEnd: {
        default: `calc(-1 * min(${SPACIOUS_ROOM}, ${END_PADDING}))`,
        [COARSE]: 0,
      },
      paddingInlineEnd: { default: SPACIOUS_ROOM, [COARSE]: 0 },
    },
    flush: {
      marginInlineEnd: {
        default: `calc(-1 * min(${GUTTER}, ${END_PADDING}))`,
        [COARSE]: 0,
      },
      paddingInlineEnd: { default: GUTTER, [COARSE]: 0 },
    },
  }),
};

const LINE = 2;
const MOVING_OPACITY = 0.6;
const BEFORE = ':is([data-drop-position="before"])';
const AFTER = ':is([data-drop-position="after"])';

// The insertion line and the dimmed row of Astryx 0.7.35
// `List/ListReorderHandle.tsx` and `List/listReorderEngine.tsx`. Astryx moves
// one line about the list; here the row the kit marks draws it, centered on
// the gap beside it.
const rowStyles = stylex.create({
  row: {
    opacity: { default: null, ":is([data-dragging])": MOVING_OPACITY },
    "::after": {
      content: '""',
      display: { default: "none", [BEFORE]: "block", [AFTER]: "block" },
      position: "absolute",
      insetInline: 0,
      blockSize: LINE,
      borderRadius: LINE / 2,
      backgroundColor: {
        default: colorVars["--color-accent"],
        [FORCED_COLORS]: "Highlight",
      },
      forcedColorAdjust: "none",
      pointerEvents: "none",
      zIndex: 2,
    },
  },
  lineInGap: {
    "::after": {
      top: {
        default: null,
        [BEFORE]: `calc((${spacingVars["--spacing-0-5"]} + ${String(LINE)}px) / -2)`,
      },
      bottom: {
        default: null,
        [AFTER]: `calc((${spacingVars["--spacing-0-5"]} + ${String(LINE)}px) / -2)`,
      },
    },
  },
  lineOnDivider: {
    "::after": {
      top: { default: null, [BEFORE]: -LINE / 2 },
      bottom: {
        default: null,
        [AFTER]: `calc(${String(-LINE / 2)}px - ${borderVars["--border-width"]})`,
        ':is([data-drop-position="after"]:last-child)': -LINE / 2,
      },
    },
  },
});

/** The dragged row's dimming and the insertion line; the caller sets the line's offset. */
export const sortableRowStyle = rowStyles.row;

const previewStyles = stylex.create({
  copy: {
    padding: 0,
    borderWidth: 0,
    overflow: "visible",
    color: "inherit",
    backgroundColor: colorVars["--color-background-surface"],
    opacity: MOVING_OPACITY,
  },
  rounded: {
    borderRadius: radiusVars["--radius-element"],
  },
});

export type SortableHandlePlacement = "start" | "end";
export type SortableHandleRevealBehavior = "always" | "adaptive";

/**
 * One row: `ListItem`'s props, the `id` the kit reports, and the `name` its
 * handle and the announcements say. A `label` that is a string is the name.
 */
export type SortableRow<M, R = never> = Omit<ListItemProps<M, R>, "label"> & {
  /** Unique in the list, or in the whole group. */
  readonly id: string;
  readonly swipe?: undefined;
} & (
    | { readonly label: string; readonly name?: string | undefined }
    | { readonly label: View.Input<M, R>; readonly name: string }
  );

export interface SortableLookProps {
  /** `end` by default. */
  readonly handlePlacement?: SortableHandlePlacement | undefined;
  /**
   * `adaptive` shows a handle while its row is hovered or holds the focus, and
   * always where the primary pointer is a finger. `always` by default.
   */
  readonly handleRevealBehavior?: SortableHandleRevealBehavior | undefined;
  /** The handle's accessible name; `Reorder <name>` by default. */
  readonly handleLabel?: ((name: string) => string) | undefined;
}

export const nameOf = <M, R>(row: SortableRow<M, R>): string =>
  row.name ?? (typeof row.label === "string" ? row.label : row.id);

type SortableParts = Pick<
  Component.Headless.Parts<typeof KitSortableGroup.SortableGroup>,
  "handle" | "item" | "preview" | "status"
>;

/**
 * Whether the handles sit outside their rows' content. After a marker, or in
 * rows that reach the container's padding edge, there is no room for that.
 */
const handleHangs = (frame: ListFrame, look: SortableLookProps) => {
  const { edge, listStyle } = listSettings(frame);
  return (
    look.handleRevealBehavior === "adaptive" &&
    edge !== "outset" &&
    edge !== "bleed" &&
    !(look.handlePlacement === "start" && listStyle !== "none")
  );
};

/** `frame` with the room its list keeps for handles that hang. */
export const sortableFrame = <F extends ListFrame>(
  frame: F,
  look: SortableLookProps,
): F => {
  if (!handleHangs(frame, look)) return frame;
  const { edge, density } = listSettings(frame);
  const room =
    edge === "flush" ? "flush" : density === "spacious" ? "spacious" : "padded";
  return {
    ...frame,
    xstyle: [gutterStyles[look.handlePlacement ?? "end"][room], frame.xstyle],
  };
};

/** The grip, for a kit `handle` part, in the look of its place. */
export const handleButton = <M>(
  h: Html.H<M>,
  label: string,
  place: {
    readonly isAtStart: boolean;
    readonly isAdaptive: boolean;
    readonly hangs: boolean;
  },
  xstyle?: stylex.StyleXStyles,
) =>
  withStyleX(elementOf(h, "button"), [
    focusOutlineStyles.focusVisible,
    handleStyles.handle,
    place.isAdaptive ? handleStyles.reveal : handleStyles.dimmed,
    place.isAtStart
      ? place.hangs
        ? handleStyles.hangAtStart
        : handleStyles.start
      : place.hangs
        ? handleStyles.hangAtEnd
        : handleStyles.end,
    xstyle,
  ])
    .attr("aria-label", label)
    .children(
      Icon(h, {
        icon: "drag",
        size: "sm",
        color: "inherit",
        xstyle: handleStyles.grip,
      }),
    );

const drawHandle = <M, R>(
  h: Html.H<M>,
  row: SortableRow<M, R>,
  frame: ListFrame,
  look: SortableLookProps,
) => {
  const isAtStart = look.handlePlacement === "start";
  const isAdaptive = look.handleRevealBehavior === "adaptive";
  const hangs = handleHangs(frame, look);
  const placement = isAtStart
    ? "start"
    : !isAdaptive && isRenderable(row.endContent)
      ? "end-slot"
      : "end";
  const isInEndSlot = placement === "end-slot";
  const label = look.handleLabel ?? ((name) => `Reorder ${name}`);
  const element = handleButton(
    h,
    label(nameOf(row)),
    { isAtStart, isAdaptive, hangs },
    [
      isInEndSlot && row.isDisabled === true && handleStyles.undimmed,
      placement === "end" && !hangs && handleStyles.afterContent,
      !isInEndSlot && row.align === "start" && handleStyles.alignStart,
      !isInEndSlot && row.align === "first-line" && handleStyles.alignFirstLine,
    ],
  );
  return { element, placement } as const;
};

export const sortableRows = <M, R>(
  h: Html.H<M>,
  parts: SortableParts,
  frame: ListFrame,
  look: SortableLookProps,
  rows: readonly SortableRow<M, R>[],
  announcement?: KitSortableList.SortableListAnnouncement,
) => {
  const settings = listSettings(frame);
  return rows.map((row) => {
    const { element, placement } = drawHandle(h, row, frame, look);
    const handle = parts.handle({ element, id: row.id });
    return parts.item({
      element: withStyleX(
        ListItem<M, R>(h, row, settings, {
          control: row.isDisabled === true ? handle.disabled(true) : handle,
          hint: announcement?.id === row.id && sortableHint(h, announcement),
          placement,
        }),
        [
          rowStyles.row,
          settings.hasDividers ? rowStyles.lineOnDivider : rowStyles.lineInGap,
          look.handleRevealBehavior === "adaptive" && containerReveal(),
        ],
      ),
      id: row.id,
    });
  });
};

/**
 * A slot's content for the copy, or nothing when it holds a component: one
 * view can't draw the same component, with the same key, twice.
 */
const copyOf = <M, R>(slot: View.Input<M, R>): View.Input<M, R> =>
  View.children<M>([slot]).some((node) =>
    [...View.nodes(node)].some(({ _tag }) => _tag === "Child"),
  )
    ? undefined
    : slot;

/** The copy of the dragged row that follows the pointer, in a list of its own. */
export const sortablePreview = <M, R>(
  h: Html.H<M>,
  parts: SortableParts,
  frame: ListFrame,
  look: SortableLookProps,
  rows: readonly SortableRow<M, R>[],
  movingId: string | undefined,
) => {
  const index = rows.findIndex(({ id }) => id === movingId);
  const row = rows[index];
  if (row === undefined) return undefined;
  const { onPress: _onPress, href: _href, ...content } = row;
  const copiedRow: SortableRow<M, R> = {
    ...content,
    name: nameOf(row),
    label: copyOf(row.label) ?? nameOf(row),
    description: copyOf(row.description),
    startContent: copyOf(row.startContent),
    endContent: copyOf(row.endContent),
  };
  const copy: ListFrame = {
    ...frame,
    // The kit gives the copy the row's own box, past the container's padding.
    edge: frame.edge === "outset" ? "padded" : frame.edge,
    start: (frame.start ?? 1) + index,
    xstyle: [
      previewStyles.copy,
      frame.hasDividers !== true &&
        frame.edge !== "bleed" &&
        previewStyles.rounded,
    ],
  };
  const { element, placement } = drawHandle(h, copiedRow, frame, look);
  return parts
    .preview(listElement(h, copy, { isBoxed: true }).attr("inert", ""))
    ?.children(
      withStyleX(
        ListItem<M, R>(h, copiedRow, listSettings(copy), {
          control: element,
          placement,
        }),
        containerReveal({ forceState: "active" }),
      ),
    );
};

/** The live region, visually hidden, that a screen reader reads `text` from. */
export const sortableStatus = <M>(
  h: Html.H<M>,
  parts: SortableParts,
  text: string | undefined,
) => parts.status(VisuallyHidden(h, { as: "div" })).children(text ?? "");

const KEYS =
  "Use the arrow keys to move it, Space or Enter to drop it, and Escape to cancel.";

/** The English sentence for one announcement; `list` names a group's list. */
export const announceInEnglish = (
  {
    _tag,
    position,
    count,
  }: Pick<
    KitSortableList.SortableListAnnouncement,
    "_tag" | "position" | "count"
  >,
  name: string,
  list?: string,
): string => {
  const place = `position ${String(position)} of ${String(count)}${
    list === undefined ? "" : ` in ${list}`
  }`;
  switch (_tag) {
    case "PickedUp": {
      return `Picked up ${name}, ${place}. ${KEYS}`;
    }
    case "Moved": {
      return `${name}, ${place}`;
    }
    case "Dropped": {
      return `Dropped ${name}, ${place}`;
    }
    case "Cancelled": {
      return `Reorder cancelled, ${name} is back at ${place}`;
    }
  }
};

// Astryx 0.7.35 List/listReorderEngine.tsx
const moveStyles = stylex.create({
  button: {
    position: "relative",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    margin: 0,
    padding: 0,
    borderWidth: 0,
    borderRadius: 4,
    backgroundColor: "transparent",
    color: "inherit",
    fontFamily: "inherit",
    fontSize: "inherit",
    lineHeight: "inherit",
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
  },
  done: { paddingInline: spacingVars["--spacing-1"] },
  disabled: { opacity: 0.5 },
});

export const showMoves = Mount.make(
  "SortableHint",
  {},
  (hint: HTMLDivElement) =>
    Effect.callback<never>((_resume, signal) => {
      const handle = hint.parentElement?.querySelector<HTMLButtonElement>(
        '[data-sortable-handle][aria-pressed="true"]',
      );
      if (!handle) return;
      handle.focus({ preventScroll: true });
      hint.showPopover({ source: handle });
      const keepFocus = (event: Event) => {
        event.preventDefault();
      };
      hint.addEventListener("pointerdown", keepFocus, { signal });
      hint.addEventListener("mousedown", keepFocus, { signal });
      const pressKey = (key: string) =>
        handle.dispatchEvent(
          new KeyboardEvent("keydown", {
            key,
            bubbles: true,
            cancelable: true,
          }),
        );
      hint.addEventListener(
        "keydown",
        (event) => {
          if (event.key !== "Escape") return;
          event.preventDefault();
          event.stopPropagation();
          handle.focus();
          pressKey(event.key);
        },
        { signal },
      );
      hint.addEventListener(
        "click",
        (event) => {
          const button =
            event.target instanceof Element && event.target.closest("button");
          if (!button || button.ariaDisabled === "true") return;
          const key = button.dataset.key;
          if (key) pressKey(key);
          else handle.click();
        },
        { signal },
      );
    }),
);

export const sortableHint = <M>(
  h: Html.H<M>,
  news: KitSortableList.SortableListAnnouncement | undefined,
) => {
  if (news?._tag !== "PickedUp" && news?._tag !== "Moved") return undefined;
  const button = (disabled: boolean, direction?: "up" | "down") =>
    withStyleX(elementOf(h, "button"), [
      focusOutlineStyles.focusVisible,
      moveStyles.button,
      !direction && moveStyles.done,
      disabled && moveStyles.disabled,
    ])
      .attr("type", "button")
      .attr("tabindex", "-1")
      .attr("aria-disabled", disabled ? "true" : undefined)
      .attr("aria-label", direction && `Move ${direction}`)
      .attr(
        "data-key",
        direction && (direction === "up" ? "ArrowUp" : "ArrowDown"),
      )
      .children(
        direction ? Kbd(h, { key: direction, keys: direction }) : "Done",
      );
  return withStyleX(elementOf(h, "div"), hintStyles.hint)
    .attr("popover", "manual")
    .onMount(showMoves())
    .children(
      withStyleX(elementOf(h, "span"), hintStyles.keys).children(
        button(news.position === 1, "up"),
        button(news.position === news.count, "down"),
        button(false),
      ),
    );
};
