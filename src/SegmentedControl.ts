// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `SegmentedControl` and `SegmentedControlItem`, ported from Astryx
 * 0.7.35 `SegmentedControl/SegmentedControl.tsx` and
 * `SegmentedControl/SegmentedControlItem.tsx` to an Effect UI view function
 * over the kit's `RadioGroup`. The styles are copied from those files, which
 * keep them private; the focus ring and the hover overlay are Astryx's
 * exported ones.
 *
 * The behavior props, `props`, `onEmit` and each item's `value`, `disabled`
 * and `readOnly`, are the kit's, as `effect/ui/kit/RadioGroup` documents
 * them. The look props keep Astryx's names.
 *
 * Left out: touch press feedback, the touch spring, and wider touch targets.
 * `disabledMessage` is a `title` on the group, not a tooltip: the
 * kit's `Tooltip` triggers only on a button or a link, and a disabled
 * group's segments take no focus.
 */

import {
  colorVars,
  durationVars,
  easeVars,
  fontWeightVars,
  radiusVars,
  shadowVars,
  sizeVars,
  spacingVars,
  typeScaleVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import { focusOutlineStyles } from "@astryxdesign/core/utils/focusOutline.stylex";
import { interactionOverlayStyles } from "@astryxdesign/core/utils/interactionOverlay.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Component from "effect/ui/Component";
import type * as Html from "effect/ui/html/Html";
import * as RadioGroup from "effect/ui/kit/RadioGroup";
import * as Mount from "effect/ui/Mount";
import type * as View from "effect/ui/View";

import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { Kbd } from "./Kbd.ts";
import { layerViewportInset } from "./layerViewportInset.stylex.ts";
import { followPan } from "./panGesture.ts";

export type SegmentedControlSize = "sm" | "md" | "lg";
export type SegmentedControlLayout = "hug" | "fill";

/** The props that draw the control, with Astryx's names and values. */
export interface SegmentedControlLookProps {
  /** The group's `aria-label`, never drawn. */
  readonly label: string;
  /** `md` by default. */
  readonly size?: SegmentedControlSize | undefined;
  /** `hug` sizes to the segments; `fill` stretches them across the container. */
  readonly layout?: SegmentedControlLayout | undefined;
  /** Why the control is disabled, shown as the native `title` while it is. */
  readonly disabledMessage?: string | undefined;
  /** StyleX styles merged after the control's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

/**
 * The kit's `RadioGroup` options: `props` without `items`, which the items
 * argument gives, `onEmit` and `key`.
 */
export interface SegmentedControlBehaviorProps<
  M,
  V extends string,
> extends Pick<
  View.Child.Options<never, RadioGroup.RadioGroupEvents<V>, M>,
  "key" | "onEmit"
> {
  readonly props: Omit<RadioGroup.RadioGroupProps<V>, "items">;
}

export type SegmentedControlProps<
  M,
  V extends string = string,
> = SegmentedControlLookProps & SegmentedControlBehaviorProps<M, V>;

export const SegmentedControlOmittedProps = {
  children: {
    rule: "react-runtime",
    reason:
      "`SegmentedControlItem` elements; the items are the third argument.",
  },
  value: { rule: "kit-owns-it", reason: "The kit's `props.value`." },
  onChange: { rule: "kit-owns-it", reason: "The kit's `Picked` event." },
  isDisabled: { rule: "kit-owns-it", reason: "The kit's `props.disabled`." },
} satisfies OmittedProps;

/** The props that draw a segment, with Astryx's names. */
export interface SegmentedControlItemLookProps<M> {
  /** The segment's text, or its `aria-label` when `isLabelHidden`. */
  readonly label: string;
  readonly isLabelHidden?: boolean | undefined;
  /** Drawn before the label. */
  readonly icon?: View.Content<M> | string | undefined;
}

/** One segment: the kit's `RadioGroupItem` and its look. */
export type SegmentedControlItemProps<
  M,
  V extends string = string,
> = RadioGroup.RadioGroupItem<V> & SegmentedControlItemLookProps<M>;

export const SegmentedControlItemOmittedProps = {
  value: { rule: "kit-owns-it", reason: "The kit's `RadioGroupItem` value." },
  isDisabled: {
    rule: "kit-owns-it",
    reason: "The kit's `RadioGroupItem` `disabled`.",
  },
} satisfies OmittedProps;

const CONCENTRIC_RADIUS =
  "max(0px, calc(var(--_segmented-control-radius) - var(--_segmented-control-padding)))";

// Copied from Astryx 0.7.35 `SegmentedControl/SegmentedControl.tsx`.
const controlStyles = stylex.create({
  container: {
    position: "relative",
    isolation: "isolate",
    anchorScope: "--segment",
    display: "inline-flex",
    alignItems: "center",
    width: "fit-content",
    maxWidth: {
      default: "none",
      ':has([role="radio"]:not([aria-label]))': "100%",
    },
    minWidth: {
      default: "auto",
      ':has([role="radio"]:not([aria-label]))': 0,
    },
    gap: spacingVars["--spacing-0-5"],
    "--_segmented-control-padding": spacingVars["--spacing-0-5"],
    padding: "var(--_segmented-control-padding)",
    backgroundColor: colorVars["--color-neutral"],
  },
  fill: {
    display: "flex",
    width: "100%",
  },
  disabled: {
    opacity: 0.5,
  },
});

// Copied from Astryx 0.7.35 `SegmentedControl/SegmentedControl.tsx`.
const controlSizeStyles = stylex.create({
  sm: {
    "--_segmented-control-radius": radiusVars["--radius-element"],
    borderRadius: "var(--_segmented-control-radius)",
  },
  md: {
    "--_segmented-control-radius": radiusVars["--radius-element"],
    borderRadius: "var(--_segmented-control-radius)",
  },
  lg: {
    "--_segmented-control-radius": radiusVars["--radius-element"],
    borderRadius: "var(--_segmented-control-radius)",
  },
});

// Copied from Astryx 0.7.35 `SegmentedControl/SegmentedControlItem.tsx`.
const itemStyles = stylex.create({
  base: {
    anchorName: { default: "none", ":focus-visible": "--segment" },
    position: "relative",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: spacingVars["--spacing-1"],
    paddingInline: spacingVars["--spacing-3"],
    backgroundColor: "transparent",
    borderWidth: 0,
    borderStyle: "none",
    fontFamily: "inherit",
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    fontWeight: fontWeightVars["--font-weight-normal"],
    color: colorVars["--color-text-secondary"],
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    whiteSpace: "nowrap",
    minWidth: 0,
    transitionProperty: "color, background-color, box-shadow",
    transitionDuration: durationVars["--duration-fast"],
    transitionTimingFunction: easeVars["--ease-standard"],
  },
  selected: {
    forcedColorAdjust: "none",
    color: {
      default: colorVars["--color-text-primary"],
      "@media (forced-colors: active)": "HighlightText",
    },
    fontWeight: fontWeightVars["--font-weight-semibold"],
  },
  lens: {
    position: "absolute",
    zIndex: -1,
    pointerEvents: "none",
    forcedColorAdjust: "none",
    borderRadius: CONCENTRIC_RADIUS,
    transitionProperty: "left, width, translate",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
    backgroundColor: {
      default: colorVars["--color-background-surface"],
      "@media (forced-colors: active)": "Highlight",
    },
    boxShadow: shadowVars["--shadow-low"],
  },
  disabled: {
    cursor: "default",
    color: colorVars["--color-text-disabled"],
  },
  fill: {
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
  },
  iconOnly: {
    flexShrink: 0,
  },
  icon: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  labelText: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    minWidth: 0,
  },
});

// Copied from Astryx 0.7.35 `SegmentedControl/SegmentedControlItem.tsx`.
const itemSizeStyles = stylex.create({
  sm: {
    height: `max(calc(${sizeVars["--size-element-sm"]} - 4px), 1lh)`,
    borderRadius: CONCENTRIC_RADIUS,
    paddingInline: spacingVars["--spacing-2"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
  },
  md: {
    height: `max(calc(${sizeVars["--size-element-md"]} - 4px), 1lh)`,
    borderRadius: CONCENTRIC_RADIUS,
    paddingInline: spacingVars["--spacing-3"],
  },
  lg: {
    height: `max(calc(${sizeVars["--size-element-lg"]} - 4px), 1lh)`,
    borderRadius: CONCENTRIC_RADIUS,
    paddingInline: spacingVars["--spacing-3"],
  },
});

// Copied from Astryx 0.7.35 `SegmentedControl/SegmentedControlItem.tsx`.
const iconSizeStyles = stylex.create({
  sm: { width: "14px", height: "14px" },
  md: { width: "16px", height: "16px" },
  lg: { width: "18px", height: "18px" },
});

// Copied from Astryx 0.7.35 `hooks/anchoredHint.tsx`.
const HINT_FADE_DURATION = "150ms";

const hintStyles = stylex.create({
  hint: {
    position: "fixed",
    positionAnchor: "--segment",
    margin: 0,
    borderWidth: 0,
    borderStyle: "none",

    backgroundColor: colorVars["--color-background-popover"],
    borderRadius: radiusVars["--radius-element"],
    boxShadow: shadowVars["--shadow-low"],
    paddingBlockStart: spacingVars["--spacing-1"],
    paddingBlockEnd: spacingVars["--spacing-1"],
    paddingInlineStart: spacingVars["--spacing-2"],
    paddingInlineEnd: spacingVars["--spacing-2"],

    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
    whiteSpace: "nowrap",

    opacity: {
      default: 0,
      ":popover-open": 1,
    },
    transitionProperty: "opacity, display, overlay",
    transitionDuration: HINT_FADE_DURATION,
    transitionBehavior: "allow-discrete",

    insetBlockStart: "anchor(end)",
    insetInlineStart: stylex.firstThatWorks(
      `max(${layerViewportInset.gutterInline}, anchor(inside))`,
      `max(${layerViewportInset.gutterInlineFallback}, anchor(inside))`,
    ),
    insetInlineEnd: 0,
    justifySelf: "self-start",
    width: "max-content",
    marginBlockStart: spacingVars["--spacing-2"],
    marginInlineEnd: stylex.firstThatWorks(
      `calc(${layerViewportInset.gutterInline})`,
      `calc(${layerViewportInset.gutterInlineFallback})`,
    ),

    pointerEvents: "none",
  },
  keys: {
    display: "inline-flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
  },
  label: {
    marginInlineStart: spacingVars["--spacing-1"],
  },
});

const arrows = ["left", "right", "up", "down"] as const;

const KeyboardHint = Mount.make(
  "SegmentedControl.KeyboardHint",
  {},
  (hint: HTMLDivElement) =>
    Effect.callback<never>((_resume, signal) => {
      const group = hint.parentElement;
      if (!group) return;
      const withinGroup = ({ relatedTarget }: FocusEvent) =>
        relatedTarget instanceof Node && group.contains(relatedTarget);
      let dismissed = false;
      const dismiss = () => {
        if (!hint.matches(":popover-open")) return;
        dismissed = true;
        hint.hidePopover();
      };
      group.addEventListener(
        "focusin",
        (event) => {
          if (
            dismissed ||
            !(event.target instanceof HTMLElement) ||
            !event.target.matches('[role="radio"]:focus-visible') ||
            withinGroup(event)
          )
            return;
          hint.showPopover();
        },
        { signal },
      );
      group.addEventListener(
        "focusout",
        (event) => {
          if (!withinGroup(event)) dismiss();
        },
        { signal },
      );
      group.addEventListener(
        "keydown",
        (event) => {
          if (event.key === "Escape" && hint.matches(":popover-open")) {
            event.preventDefault();
            dismiss();
          } else if (event.key.startsWith("Arrow")) dismiss();
        },
        { signal, capture: true },
      );
      group.addEventListener("pointerdown", dismiss, { signal });
    }),
);

const layoutPixel = (value: number) => Math.round(value * 64) / 64;

const placeLens = (lens: HTMLSpanElement) => {
  const track = lens.parentElement;
  const selected = track?.querySelector(
    ':scope > [role="radio"][aria-checked="true"]',
  );
  if (!track || !selected) return;
  const origin = track.getBoundingClientRect();
  const box = selected.getBoundingClientRect();
  if (!box.width || !box.height) return;
  const style = getComputedStyle(selected);
  const width = layoutPixel(Number.parseFloat(style.width));
  const height = layoutPixel(Number.parseFloat(style.height));
  const left = ((box.left - origin.left) * width) / box.width;
  const top = ((box.top - origin.top) * height) / box.height;
  lens.style.left = `${String(layoutPixel(left) - track.clientLeft)}px`;
  lens.style.top = `${String(layoutPixel(top) - track.clientTop)}px`;
  lens.style.width = `${String(width)}px`;
  lens.style.height = `${String(height)}px`;
};

const dragSelection = (
  lens: HTMLSpanElement,
  selected: HTMLButtonElement,
  radios: readonly HTMLButtonElement[],
) => {
  let start = 0;
  const restore = () => {
    lens.style.transitionProperty = "";
    lens.style.translate = "";
  };

  const move = (x: number) => {
    const box = selected.getBoundingClientRect();
    const centers = radios.map((radio) => {
      const rect = radio.getBoundingClientRect();
      return rect.left + rect.width / 2;
    });
    const center = Math.max(
      Math.min(...centers),
      Math.min(x, Math.max(...centers)),
    );
    const scale =
      Number.parseFloat(getComputedStyle(selected).width) / box.width;
    lens.style.translate = `${String((center - box.left - box.width / 2) * scale)}px`;
  };
  return followPan(
    selected,
    { axis: "x" },
    {
      onStart: (direction, from) => {
        start = from.x + direction.x;
        lens.style.transitionProperty = "none";
        move(start);
        return "take";
      },
      onMove: ({ x }) => move(start + x),
      onCancel: restore,
      onEnd: ({ moved }) => {
        const x = start + moved.x;
        const distance = (radio: HTMLButtonElement) => {
          const box = radio.getBoundingClientRect();
          return Math.max(box.left - x, x - box.right, 0);
        };
        const target = radios.reduce(
          (nearest, radio) =>
            distance(radio) < distance(nearest) ? radio : nearest,
          selected,
        );
        restore();
        if (
          target === selected ||
          target.disabled ||
          target.hasAttribute("data-readonly")
        )
          return;
        target.focus({ preventScroll: true });
        target.click();
      },
    },
  );
};

// In hug layout a sibling changing width also moves the selected radio.
const SlideSelection = Mount.make(
  "SegmentedControl.SlideSelection",
  {
    args: {
      index: Schema.Number,
      values: Schema.Array(Schema.String),
      draggable: Schema.Boolean,
    },
    paint: placeLens,
  },
  (lens: HTMLSpanElement, _args, changes) =>
    Effect.scoped(
      Effect.gen(function* () {
        let drag: ReturnType<typeof followPan> | undefined;
        const resize = yield* Effect.acquireRelease(
          Effect.sync(
            () =>
              new ResizeObserver(() => {
                placeLens(lens);
              }),
          ),
          (observer) =>
            Effect.sync(() => {
              drag?.stop();
              observer.disconnect();
            }),
        );
        yield* Stream.runForEach(changes, ({ index, draggable }) =>
          Effect.sync(() => {
            const track = lens.parentElement;
            if (!track) return;
            drag?.stop();
            lens.style.transitionProperty = "";
            lens.style.translate = "";
            const radios = Array.from(
              track.querySelectorAll<HTMLButtonElement>(
                ':scope > [role="radio"]',
              ),
            );
            const selected = radios[index];
            drag =
              draggable && selected
                ? dragSelection(lens, selected, radios)
                : undefined;
            placeLens(lens);
            resize.disconnect();
            resize.observe(track);
            for (const radio of radios) {
              resize.observe(radio);
            }
          }),
        );
        return Component.noop;
      }),
    ),
);

/**
 * Makes a segmented control whose value and `Picked` event use the supplied
 * string-valued schema, over the kit's `makeRadioGroup`. Make it once at
 * module level: each call makes a new component.
 *
 * The control draws the kit's `RadioGroup`, as Astryx draws a radiogroup:
 * Tab reaches the selected segment, the arrow keys move to the next segment
 * and pick it, wrapping at the ends. First keyboard entry shows the arrow
 * keys until navigation, Escape, pointer press or blur. Click a segment or drag the checked
 * segment to pick on release. Each pick emits the kit's `Picked`. The items
 * are the third argument, where Astryx takes
 * `SegmentedControlItem` children.
 *
 * The result carries the kit component it draws as `RadioGroup`. A `Scene`
 * of the caller, where that component is a leaf, sends its events with
 * `childEmit(<made>.RadioGroup, key, event)`.
 */
export const makeSegmentedControl = <V extends string>(options: {
  readonly value: Schema.Codec<V, string>;
}) => {
  const Group = RadioGroup.makeRadioGroup(options);
  const view = <M>(
    h: Html.H<M>,
    props: SegmentedControlProps<M, V>,
    items: readonly SegmentedControlItemProps<M, V>[],
  ) => {
    const size = props.size ?? "md";
    const index = items.findIndex((item) => item.value === props.props.value);
    const isFill = props.layout === "fill";
    const isDisabled = props.props.disabled === true;
    return Group(h, {
      key: props.key,
      props: {
        ...props.props,
        items: items.map(({ value, disabled, readOnly }) => ({
          value,
          disabled,
          readOnly,
        })),
      },
      onEmit: props.onEmit,
      view: (group) =>
        group
          .root(
            withStyleX(
              withThemeProps(elementOf(h, "div"), "segmented-control", {
                size,
              }),
              [
                controlStyles.container,
                controlSizeStyles[size],
                isFill && controlStyles.fill,
                isDisabled && controlStyles.disabled,
                props.xstyle,
              ],
            )
              .attr("aria-label", props.label)
              .attr("title", isDisabled ? props.disabledMessage : undefined),
          )
          .children(
            items.map((item) => {
              const isSelected = item.value === props.props.value;
              const isItemDisabled = isDisabled || item.disabled === true;
              const isLabelHidden = item.isLabelHidden === true;
              const button = withStyleX(elementOf(h, "button"), [
                focusOutlineStyles.focusVisible,
                itemStyles.base,
                itemSizeStyles[size],
                isFill && itemStyles.fill,
                isLabelHidden && itemStyles.iconOnly,
                isSelected && itemStyles.selected,
                !isSelected &&
                  !isItemDisabled &&
                  interactionOverlayStyles.backgroundColor,
                isItemDisabled && itemStyles.disabled,
              ]).attr("aria-label", isLabelHidden ? item.label : undefined);
              // After the part, so Astryx's `data-disabled="disabled"`
              // replaces the kit's empty flag.
              return withThemeProps(
                group.radio({ element: button, value: item.value }),
                "segmented-control-item",
                {
                  size,
                  selected: isSelected ? "selected" : undefined,
                  disabled: isItemDisabled ? "disabled" : undefined,
                },
              ).children(
                item.icon !== undefined &&
                  withStyleX(elementOf(h, "span"), [
                    itemStyles.icon,
                    iconSizeStyles[size],
                  ]).children(item.icon),
                !isLabelHidden &&
                  withStyleX(
                    elementOf(h, "span"),
                    itemStyles.labelText,
                  ).children(item.label),
              );
            }),
            !isDisabled &&
              withStyleX(elementOf(h, "div"), hintStyles.hint)
                .attr("popover", "manual")
                .attr("role", "none")
                .attr("aria-hidden", "true")
                .onMount(KeyboardHint())
                .children(
                  withStyleX(elementOf(h, "span"), hintStyles.keys).children(
                    arrows.map((keys) => Kbd(h, { key: keys, keys })),
                  ),
                  withStyleX(elementOf(h, "span"), hintStyles.label).children(
                    "to navigate",
                  ),
                ),
            index !== -1 &&
              withThemeProps(
                withStyleX(elementOf(h, "span"), itemStyles.lens),
                "segmented-control-item",
                { selected: "selected" },
              )
                .attr("aria-hidden", "true")
                .onMount(
                  SlideSelection({
                    index,
                    values: items.map((item) => item.value),
                    draggable:
                      !isDisabled &&
                      !props.props.readOnly &&
                      !items[index]?.disabled &&
                      !items[index]?.readOnly,
                  }),
                ),
          ),
    });
  };
  return Object.assign(view, { RadioGroup: Group });
};

/** A segmented control over string values, as the kit's `RadioGroup`. */
export const SegmentedControl = makeSegmentedControl({ value: Schema.String });
