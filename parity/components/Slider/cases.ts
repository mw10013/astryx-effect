import type { SliderProps as PortSliderProps } from "#astryx-effect/Slider.ts";
import type { Case, Node } from "#parity/cases.ts";
import { vstack, W } from "#parity/shared/cases.ts";

// Without `onEmit`, which each host wires on its own, and the StyleX styles.
type SliderProps = Omit<
  PortSliderProps<never>,
  "onEmit" | "containerXstyle" | "controlXstyle"
>;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Slider: {
      readonly props: SliderProps;
      readonly children: readonly [];
    };
  }
}

type SliderCase = Partial<Omit<SliderProps, "props">> & {
  readonly props?: Partial<SliderProps["props"]> | undefined;
};
const slider = ({ props, ...look }: SliderCase = {}): Node => ({
  component: "Slider",
  props: {
    label: "Volume",
    valueDisplay: "none",
    ...look,
    props: { value: 40, ...props },
  },
  children: [],
});

/** Padded, so a focus ring or a tooltip outside the field is in the screenshot. */
const room = (child: Node, padding: 2 | 6 = 2): Node =>
  vstack({ padding, hAlign: "stretch" }, child);

// The text box's width is in `ch`, so the track's length isn't whole.
const SUBPIXEL = {
  reason:
    "The port places the thumb with a percentage `left`, which Chrome paints at a whole pixel; Astryx translates it by a fraction of a track whose length isn't whole, so the thumb sits under a pixel apart.",
};

const MARKS = [
  { value: 0, label: "0" },
  { value: 25 },
  { value: 50, label: "50" },
  { value: 75 },
  { value: 100, label: "100" },
];

export const cases: readonly Case[] = [
  { id: "slider", width: W, node: slider() },
  ...[0, 100].map((value) => ({
    id: `slider-value-${String(value)}`,
    width: W,
    node: slider({ props: { value } }),
  })),
  {
    id: "slider-range",
    width: W,
    node: slider({ props: { value: [20, 80] } }),
  },
  {
    id: "slider-step",
    width: W,
    node: slider({ props: { value: 0.3, min: 0, max: 1, step: 0.1 } }),
  },
  {
    id: "slider-text",
    width: W,
    expectedDiff: SUBPIXEL,
    node: slider({ valueDisplay: "text" }),
  },
  {
    id: "slider-text-format",
    width: W,
    expectedDiff: SUBPIXEL,
    node: slider({
      valueDisplay: "text",
      formatValue: (value) => `${String(value)}%`,
    }),
  },
  {
    id: "slider-range-text",
    width: W,
    expectedDiff: SUBPIXEL,
    node: slider({ valueDisplay: "text", props: { value: [20, 80] } }),
  },
  { id: "slider-marks", width: W, node: slider({ marks: MARKS }) },
  {
    id: "slider-range-marks",
    width: W,
    node: slider({ marks: MARKS, props: { value: [20, 80] } }),
  },
  {
    id: "slider-vertical",
    width: W,
    node: slider({ props: { orientation: "vertical" } }),
  },
  {
    id: "slider-vertical-range-marks",
    width: W,
    node: slider({
      marks: MARKS,
      props: { orientation: "vertical", value: [20, 80] },
    }),
  },
  {
    id: "slider-disabled",
    width: W,
    node: slider({ props: { disabled: true }, description: "Locked" }),
  },
  {
    id: "slider-description",
    width: W,
    node: slider({ description: "The level of every sound" }),
  },
  { id: "slider-required", width: W, node: slider({ isRequired: true }) },
  { id: "slider-optional", width: W, node: slider({ isOptional: true }) },
  {
    id: "slider-label-hidden",
    width: W,
    node: slider({ isLabelHidden: true }),
  },
  { id: "slider-width", width: W, node: slider({ width: 200 }) },
  {
    id: "slider-status-error",
    width: W,
    node: slider({ props: { invalid: true }, error: "Too loud" }),
  },
  {
    id: "slider-status-warning",
    width: W,
    node: slider({ status: { type: "warning", message: "Quite loud" } }),
  },
  {
    id: "slider-status-success",
    width: W,
    node: slider({ status: { type: "success" } }),
  },
  {
    id: "slider-hover",
    width: W,
    node: room(slider({ props: { value: 50 } })),
    state: { pseudo: "hover", target: "Volume" },
    expectedDiff: {
      reason:
        "CDP forces `:hover` on the port's range input, inside the thumb, and not on the thumb that draws the hover; a real pointer hovers both.",
    },
  },
  {
    id: "slider-focus-visible",
    width: W,
    node: room(slider({ props: { value: 50 } })),
    state: { pseudo: "focus-visible", target: "Volume" },
  },
  {
    id: "slider-range-focus-visible",
    width: W,
    node: room(slider({ props: { value: [25, 75] } })),
    state: { pseudo: "focus-visible", target: "Maximum value" },
  },
  {
    // The value tooltip shows over the focused thumb.
    id: "slider-tooltip-focus-visible",
    width: W,
    node: room(slider({ valueDisplay: "tooltip", props: { value: 50 } }), 6),
    state: { pseudo: "focus-visible", target: "Volume" },
    expectedDiff: {
      reason:
        "The port's tooltip is drawn on the thumb and centered by translate; Astryx's is a top-layer popover that anchor positioning places, half a pixel apart.",
    },
  },
];
