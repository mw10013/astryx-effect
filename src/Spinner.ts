// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `Spinner`, ported from Astryx 0.7.35 `Spinner/Spinner.tsx` to an
 * Effect UI view function: a track ring and a turning arc, both SVG circles,
 * sized and colored by the four public vars a theme can override. The styles
 * and the rotor's turn (`Spinner/spinnerRotor.ts`) are copied, since Astryx
 * keeps them private.
 *
 * Left out: the `<length>` registration of the private geometry vars, which
 * only matters to a theme that writes a bare `0`; the rotor's phase sync,
 * which pins every ring to one start time.
 */

import {
  colorVars,
  durationVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";

import { indicatorOf } from "./indicators.ts";
import {
  classOf,
  elementOf,
  type ElementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { loadingMessage, SpeakLoading } from "./loadingAnnouncement.ts";
import { Text } from "./Text.ts";

// Copied from Astryx 0.7.35 `Spinner/Spinner.tsx`.
const ARC_FRACTION = 0.375;
const SIZES = {
  sm: { diameter: 10, border: 2 },
  md: { diameter: 14, border: 3 },
  lg: { diameter: 18, border: 3 },
  xl: { diameter: 28, border: 4 },
};
const RESOLVED_DIAMETER = "--_spinner-ring-diameter";
const RESOLVED_STROKE = "--_spinner-ring-stroke";
const BOX_SIZE = "--_spinner-box-size";

export type SpinnerSize = keyof typeof SIZES;

export type SpinnerShade = "default" | "onMedia" | "subtle" | "inherit";

// Copied from Astryx 0.7.35 `Spinner/spinnerRotor.ts`.
const rotation = stylex.keyframes({
  "0%": { transform: "rotate(0deg)" },
  "100%": { transform: "rotate(36000deg)" },
});

// Copied from Astryx 0.7.35 `Spinner/spinnerRotor.ts`.
const rotorStyles = stylex.create({
  turn: {
    willChange: "transform",
    animationDuration: {
      default: `calc(var(--_astryx-pre-tempo-duration-slow-min, ${durationVars["--duration-slow-min"]}) * 100)`,
      "@media (prefers-reduced-motion: reduce)": `calc(3s * 100)`,
    },
    animationIterationCount: "infinite",
    animationName: rotation,
    animationTimingFunction: "linear",
  },
});

// Copied from Astryx 0.7.35 `Spinner/Spinner.tsx`.
const styles = stylex.create({
  themeSpinner: {
    display: "block",
    gridArea: "1 / 1",
    width: "100%",
    height: "100%",
  },
  wrapper: {
    display: "inline-flex",
    flexDirection: "column",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
  },
  spinner: {
    display: "inline-grid",
    placeItems: "center",
    verticalAlign: "middle",
    [RESOLVED_DIAMETER]: "var(--spinner-diameter)",
    [RESOLVED_STROKE]: "var(--spinner-stroke-width)",
    [BOX_SIZE]: `calc(var(${RESOLVED_DIAMETER}) + var(${RESOLVED_STROKE}) * 2)`,
    flexShrink: 0,
  },
  ring: {
    backfaceVisibility: "hidden",
    display: "block",
    gridArea: "1 / 1",
    width: `var(${BOX_SIZE})`,
    height: `var(${BOX_SIZE})`,
    overflow: "visible",
  },
  rotor: {
    display: "block",
    gridArea: "1 / 1",
    width: `var(${BOX_SIZE})`,
    height: `var(${BOX_SIZE})`,
  },
  circle: {
    fill: "none",
    transformBox: "fill-box",
    transformOrigin: "center",
    strokeLinecap: "round",
    r: `calc(var(${RESOLVED_DIAMETER}) / 2)`,
    strokeWidth: `var(${RESOLVED_STROKE})`,
  },
  arc: {
    stroke: "var(--spinner-color)",
    transform: "rotate(-90deg)",
    strokeDasharray: `calc(var(${RESOLVED_DIAMETER}) * 3.141592653589793 * var(--spinner-arc-fraction)) calc(var(${RESOLVED_DIAMETER}) * 3.141592653589793 * (1 - var(--spinner-arc-fraction)))`,
  },
  track: { stroke: "var(--spinner-track-color)" },
});

// Copied from Astryx 0.7.35 `Spinner/Spinner.tsx`.
const sizeStyles = stylex.create({
  sm: {
    "--spinner-diameter": "10px",
    "--spinner-stroke-width": "2px",
    "--spinner-arc-fraction": "0.375",
  },
  md: {
    "--spinner-diameter": "14px",
    "--spinner-stroke-width": "3px",
    "--spinner-arc-fraction": "0.375",
  },
  lg: {
    "--spinner-diameter": "18px",
    "--spinner-stroke-width": "3px",
    "--spinner-arc-fraction": "0.375",
  },
  xl: {
    "--spinner-diameter": "28px",
    "--spinner-stroke-width": "4px",
    "--spinner-arc-fraction": "0.375",
  },
});

// Copied from Astryx 0.7.35 `Spinner/Spinner.tsx`.
const shadeStyles = stylex.create({
  default: {
    "--spinner-color": colorVars["--color-accent"],
    "--spinner-track-color": colorVars["--color-track"],
  },
  subtle: {
    "--spinner-color": colorVars["--color-text-secondary"],
    "--spinner-track-color": colorVars["--color-track"],
  },
  onMedia: {
    "--spinner-color": colorVars["--color-on-dark"],
    "--spinner-track-color": colorVars["--color-on-dark"],
  },
  inherit: {
    "--spinner-color": "currentColor",
    "--spinner-track-color": "currentColor",
  },
});

// Copied from Astryx 0.7.35 `Spinner/Spinner.tsx`.
const trackOpacityStyles = stylex.create({
  default: { strokeOpacity: 1 },
  subtle: { strokeOpacity: 1 },
  onMedia: { strokeOpacity: 77 / 255 },
  inherit: { strokeOpacity: 0.3 },
});

export interface SpinnerProps {
  /** `md` by default: a 10, 14, 18 or 28 pixel ring. */
  readonly size?: SpinnerSize | undefined;
  /** `default` by default, the accent color. */
  readonly shade?: SpinnerShade | undefined;
  /** Drawn below the ring, and its accessible name. */
  readonly label?: string | undefined;
  /** The accessible name, over `label`; "Loading" when neither is set. */
  readonly "aria-label"?: string | undefined;
  /** StyleX styles merged after the spinner's own. */
  readonly xstyle?: stylex.StyleXStyles | undefined;
}

export const SpinnerOmittedProps = {} satisfies OmittedProps;

/**
 * An animated loading indicator, a `progressbar` named by `aria-label`, else
 * `label`, else "Loading"; a blank one names nothing. A spinner inside something that already
 * says it is busy, such as a loading `Button`, takes `aria-hidden` from the
 * caller.
 */
export const Spinner = <M>(
  h: Html.H<M>,
  props: SpinnerProps = {},
): ElementOf<M, "span"> | ElementOf<M, "div"> => {
  const size = props.size ?? "md";
  const shade = props.shade ?? "default";
  const { border, diameter } = SIZES[size];
  const frame = diameter + border * 2;
  const circumference = Math.PI * diameter;
  const arc = circumference * ARC_FRACTION;
  const hasLabel = props.label !== undefined && props.label.trim() !== "";
  const circle = (
    styled: stylex.StyleXArray<unknown>,
    attributes: Readonly<Record<string, string>> = {},
  ) =>
    h.circle.class(classOf([styles.circle, styled])).attrs({
      cx: "50%",
      cy: "50%",
      r: String(diameter / 2),
      "stroke-width": String(border),
      ...attributes,
    });
  const progressbar = {
    role: "progressbar" as const,
    "aria-label":
      [props["aria-label"], props.label].find(
        (name) => name !== undefined && name.trim() !== "",
      ) ?? loadingMessage(h),
  };
  const announce = SpeakLoading({
    message: progressbar["aria-label"],
    buttonOverlay: false,
  });
  const themed = indicatorOf(h, "spinner");
  // The theme's vars sit on whichever element carries `astryx-spinner`.
  const ring = withStyleX(
    hasLabel
      ? elementOf(h, "span")
      : withThemeProps(elementOf(h, "span"), "spinner", { size, shade }),
    [
      styles.spinner,
      !hasLabel && sizeStyles[size],
      !hasLabel && shadeStyles[shade],
      !hasLabel && props.xstyle,
    ],
    {
      width: `var(${BOX_SIZE}, ${String(frame)}px)`,
      height: `var(${BOX_SIZE}, ${String(frame)}px)`,
    },
  ).children(
    themed !== undefined &&
      withStyleX(elementOf(h, "span"), styles.themeSpinner)
        .attr("aria-hidden", "true")
        .children(themed(h, { state: "busy" })),
    themed === undefined &&
      h.svg
        .class(classOf(styles.ring))
        .attrs({ width: "0", height: "0", "aria-hidden": "true" })
        .children(circle([styles.track, trackOpacityStyles[shade]])),
    themed === undefined &&
      withStyleX(elementOf(h, "span"), [styles.rotor, rotorStyles.turn])
        .attr("aria-hidden", "true")
        .children(
          h.svg
            .class(classOf(styles.ring))
            .attrs({ width: String(frame), height: String(frame) })
            .children(
              circle(styles.arc, {
                "stroke-dasharray": `${String(arc)} ${String(circumference - arc)}`,
              }),
            ),
        ),
  );
  if (!hasLabel) return ring.attrs(progressbar).onMount(announce);
  return withStyleX(
    withThemeProps(elementOf(h, "div"), "spinner", { size, shade }),
    [styles.wrapper, sizeStyles[size], shadeStyles[shade], props.xstyle],
  )
    .attrs(progressbar)
    .onMount(announce)
    .children(
      ring,
      Text(h, { type: "body", weight: "bold" })
        .attr("aria-hidden", "true")
        .children(props.label),
    );
};
