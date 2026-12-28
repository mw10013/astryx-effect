// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `MediaTheme`, ported from Astryx 0.7.35 `theme/MediaTheme.tsx` and
 * `theme/MediaThemeSurface.tsx`: colors that read on a photo, a video or an
 * inverted surface, whatever the page's mode. `auto` measures the surface as
 * `hooks/useAutoMediaMode.ts` does.
 *
 * It takes its content as a function of `h`, `view: (h) => …`, as `Theme` does.
 */

import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import { parseColor } from "@astryxdesign/core/utils";
import * as stylex from "@stylexjs/stylex";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import {
  type ElementOf,
  elementOf,
  type OmittedProps,
  withStyleX,
} from "./internal.ts";
import { type MediaSide, mediaSideOf, paintOver } from "./mediaSide.ts";
import { readsOfLook } from "./pageLook.ts";

// Copied from Astryx 0.7.35 `theme/MediaThemeSurface.tsx`.
const styles = stylex.create({
  root: { display: "contents" },
  active: { color: colorVars["--color-text-primary"] },
});

/**
 * The box that puts its children on one media side. A component whose side is
 * fixed, such as `Lightbox`, draws it without `MediaTheme`'s measuring.
 */
export const mediaSurface = <M>(
  root: ElementOf<M, "div">,
  side: MediaSide,
  /** The side on a dark page, where it differs. */
  darkPageSide?: "dark" | "light",
) =>
  withStyleX(root, [styles.root, side !== "off" && styles.active])
    .attr("data-astryx-media", side === "off" ? undefined : side)
    .attr(
      "data-astryx-media-dark-page",
      side === "off" ? undefined : darkPageSide,
    );

/** The color behind `element`, or `null` over an image or no opaque layer. */
const backdropOf = (element: HTMLElement) => {
  const layers = [];
  for (
    let node: HTMLElement | null = element;
    node !== null;
    node = node.parentElement
  ) {
    const { backgroundColor, backgroundImage } = getComputedStyle(node);
    if (backgroundImage !== "none") return null;
    const color = parseColor(backgroundColor);
    if (color === null || color.a === 0) continue;
    if (color.a >= 1)
      return layers.reduceRight((under, top) => paintOver(top, under), color);
    layers.push(color);
  }
  return null;
};

/** The colors `tokens` paint in `host`: a token's own text can be `light-dark()`. */
const paintedIn = (host: HTMLElement, tokens: readonly string[]) => {
  const probe = host.ownerDocument.createElement("span");
  probe.style.display = "none";
  host.append(probe);
  const colors = tokens.map((token) => {
    probe.style.color = `var(${token})`;
    return parseColor(getComputedStyle(probe).color);
  });
  probe.remove();
  return colors;
};

const measuredSide = (surface: HTMLElement): MediaSide | null => {
  const backdrop = backdropOf(surface);
  if (backdrop === null) return null;
  const [ambient = null, onDark, onLight] = paintedIn(surface, [
    "--color-text-primary",
    "--color-on-dark",
    "--color-on-light",
  ]);
  return onDark && onLight
    ? mediaSideOf({ surface: backdrop, ambient, onDark, onLight })
    : null;
};

const Side = Schema.NullOr(Schema.Literals(["dark", "light", "off"]));

const MediaThemeMessage = UiSchema.TaggedEnum({ MeasuredSide: { side: Side } });

/** Measures the parent, which paints the surface and is outside the side. */
const MeasureSide = Mount.makeStream(
  "MediaTheme.MeasureSide",
  {},
  (root: HTMLElement) =>
    readsOfLook(root, () =>
      root.parentElement === null ? null : measuredSide(root.parentElement),
    ),
);

const HeldMediaTheme = Html.component({
  name: "AstryxMediaTheme",
  props: Schema.Struct({ isMeasured: Schema.Boolean }),
  model: Schema.Struct({ side: Side }),
  message: MediaThemeMessage,
  restore: false,
}).make({
  init: () => ({ side: null }),
  update: (_$, { side }) => ({ side }),
  parts: (p, model) => ({
    side: model.side,
    root: p.part("div", (b) =>
      p.props.isMeasured
        ? b.onMount(
            MeasureSide().pipe(
              Mount.map((side) => MediaThemeMessage.MeasuredSide({ side })),
            ),
          )
        : b,
    ),
  }),
});

/** `dark` and `light` name the surface, not the text. */
export type MediaThemeMode = "dark" | "light" | "auto" | "off";

export interface MediaThemeProps<M, R = never> {
  /** Tells two `MediaTheme`s in one view apart. */
  readonly key?: string | undefined;
  /**
   * The surface under the content. `auto` measures what is painted there and
   * leaves the page's colors where they already read; `off` keeps them.
   */
  readonly mode: MediaThemeMode;
  /**
   * What `auto` uses where it cannot measure: on the server, in the first
   * render, and over an image. `dark` by default.
   */
  readonly fallback?: "dark" | "light" | undefined;
  /** Draws the content with the `h` it is given. */
  readonly view: (h: Html.H<M>) => View.Content<M, R>;
}

export const MediaThemeOmittedProps = {
  children: {
    rule: "react-runtime",
    reason: "`view` draws the content, as `Theme`'s does.",
  },
} satisfies OmittedProps;

/** Draws `view` for the surface under it. */
export const MediaTheme = <M, R = never>(
  h: Html.H<M>,
  { key, mode, fallback = "dark", view }: MediaThemeProps<M, R>,
) =>
  HeldMediaTheme(h, {
    ...(key === undefined ? {} : { key }),
    props: { isMeasured: mode === "auto" },
    view: ({ root, side }) =>
      mediaSurface(
        root(elementOf(h, "div")),
        mode === "auto" ? (side ?? fallback) : mode,
      ).children(view(h)),
  });
