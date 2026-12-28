// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * What `SortableList` and `SortableGroup` share: a `ListItem` row with a grip
 * handle, the insertion line, the lifted copy and the announcements. The look
 * is Astryx 0.7.35's reorderable `List`, whose styles are copied, since Astryx
 * keeps them private. It hangs on the data attributes the kit writes.
 *
 * Left out: the hint anchored to the handle, the handle that shows only on
 * hover (`revealBehavior: "adaptive"`), the glide of the rows after a drop,
 * and a finger's larger hit band.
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
import type * as Component from "effect/ui/Component";
import type * as Html from "effect/ui/html/Html";
import type * as KitSortableGroup from "effect/ui/kit/SortableGroup";
import type * as KitSortableList from "effect/ui/kit/SortableList";
import * as View from "effect/ui/View";

import { Icon } from "./Icon.ts";
import { elementOf, isRenderable, withStyleX } from "./internal.ts";
import { listElement, type ListFrame, listSettings } from "./List.ts";
import { ListItem, type ListItemProps } from "./ListItem.ts";
import { VisuallyHidden } from "./VisuallyHidden.ts";

// The sizes of Astryx 0.7.35 `internal/reorderHandle.stylex.ts`.
const GRIP = "1rem";
const TARGET_REACH = "max(4px, (24px - 1rem) / 2)";
const TOUCH_REACH = "calc((44px - 1rem) / 2)";
const INSET = "var(--_item-inset-inline, 0px)";
const EDGE_GUARD = `max(0px, calc(${TARGET_REACH} - ${INSET}))`;
const TOUCH_EDGE_GUARD = `max(0px, calc(${TOUCH_REACH} - ${INSET}))`;
const COARSE = "@media (pointer: coarse)";
const FORCED_COLORS = "@media (forced-colors: active)";
const PRESSED = ':is([aria-pressed="true"])';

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
  dimmed: {
    opacity: { default: 1, ":disabled": 0.5 },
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

/** Where each row's handle sits: after its content, or before it. */
export type SortableHandlePlacement = "start" | "end";

/**
 * One row: `ListItem`'s props, the `id` the kit reports, and the `name` its
 * handle and the announcements say. A `label` that is a string is the name.
 */
export type SortableRow<M, R = never> = Omit<ListItemProps<M, R>, "label"> & {
  /** Unique in the list, or in the whole group. */
  readonly id: string;
} & (
    | { readonly label: string; readonly name?: string | undefined }
    | { readonly label: View.Input<M, R>; readonly name: string }
  );

/** The props both sortables add to the list's look. */
export interface SortableLookProps {
  /** `end` by default. */
  readonly handlePlacement?: SortableHandlePlacement | undefined;
  /** The handle's accessible name; `Reorder <name>` by default. */
  readonly handleLabel?: ((name: string) => string) | undefined;
}

export const nameOf = <M, R>(row: SortableRow<M, R>): string =>
  row.name ?? (typeof row.label === "string" ? row.label : row.id);

type SortableParts = Pick<
  Component.Headless.Parts<typeof KitSortableGroup.SortableGroup>,
  "handle" | "item" | "preview" | "status"
>;

const drawHandle = <M, R>(
  h: Html.H<M>,
  row: SortableRow<M, R>,
  look: SortableLookProps,
) => {
  const isAtStart = look.handlePlacement === "start";
  const placement = isAtStart
    ? "start"
    : isRenderable(row.endContent)
      ? "end-slot"
      : "end";
  const isInEndSlot = placement === "end-slot";
  const label = look.handleLabel ?? ((name) => `Reorder ${name}`);
  const element = withStyleX(elementOf(h, "button"), [
    focusOutlineStyles.focusVisible,
    handleStyles.handle,
    // A disabled row dims its end slot.
    !(isInEndSlot && row.isDisabled === true) && handleStyles.dimmed,
    isAtStart ? handleStyles.start : handleStyles.end,
    placement === "end" && handleStyles.afterContent,
    !isInEndSlot && row.align === "start" && handleStyles.alignStart,
    !isInEndSlot && row.align === "first-line" && handleStyles.alignFirstLine,
  ])
    .attr("aria-label", label(nameOf(row)))
    .children(
      Icon(h, {
        icon: "drag",
        size: "sm",
        color: "inherit",
        xstyle: handleStyles.grip,
      }),
    );
  return { element, placement } as const;
};

/** A list's rows, each the kit's `item` with its `handle`. */
export const sortableRows = <M, R>(
  h: Html.H<M>,
  parts: SortableParts,
  frame: ListFrame,
  look: SortableLookProps,
  rows: readonly SortableRow<M, R>[],
) => {
  const settings = listSettings(frame);
  return rows.map((row) => {
    const { element, placement } = drawHandle(h, row, look);
    const handle = parts.handle({ element, id: row.id });
    return parts.item({
      element: withStyleX(
        ListItem<M, R>(h, row, settings, {
          control: row.isDisabled === true ? handle.disabled(true) : handle,
          placement,
        }),
        [
          rowStyles.row,
          settings.hasDividers ? rowStyles.lineOnDivider : rowStyles.lineInGap,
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
  const { element, placement } = drawHandle(h, copiedRow, look);
  return parts
    .preview(listElement(h, copy, { isBoxed: true }).attr("inert", ""))
    ?.children(
      ListItem<M, R>(h, copiedRow, listSettings(copy), {
        control: element,
        placement,
      }),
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
