import { stableClassName } from "@astryxdesign/core/naming";
import type { SizeValue } from "@astryxdesign/core/utils";
import * as stylex from "@stylexjs/stylex";
import type * as Types from "effect/Types";
import type * as Html from "effect/ui/html/Html";
import type * as Positioning from "effect/ui/kit/Positioning";

import type { Scope } from "./scope.ts";

/**
 * The builder `h[tag].class(...)` returns, as `h.div.class(...)` does. `R` is
 * not inferred from where a port is used, which would give `unknown` in an
 * array of children. TypeScript's own `NoInfer` would seal a union of services.
 */
export type ElementOf<M, T extends Html.ContainerTag, R = never> = Html.Element<
  M,
  Types.NoInfer<R>,
  Html.EventsOf<T>,
  HTMLElementTagNameMap[T],
  T
>;

/**
 * `h[tag]` for a tag the caller picks. Its shorthand call is dropped, so the
 * result is the plain builder of `ElementOf`.
 */
export const elementOf = <M, T extends Html.ContainerTag>(
  h: Html.H<M>,
  tag: T,
): ElementOf<M, T> => h[tag] as unknown as ElementOf<M, T>;

/** The builder methods the helpers below call, each returning the builder. */
export interface Styled<B> {
  readonly class: (...tokens: readonly Html.ClassToken[]) => B;
  readonly style: (style: Html.Style) => B;
  readonly attrs: (attributes: Readonly<Record<`data-${string}`, string>>) => B;
}

/**
 * Sets the class and the inline style of one `stylex.props` call, so StyleX
 * merges `styles` in order and keeps dynamic values. `style` adds inline
 * declarations after StyleX's, as Astryx's components merge their `style`.
 */
export const withStyleX = <B extends Styled<B>>(
  element: B,
  styles: stylex.StyleXArray<unknown>,
  style: Html.Style = {},
): B => {
  // Astryx's literal-valued styles fall outside `StyleXStyles`, which `props`
  // takes, though StyleX compiled them.
  const props = stylex.props(styles as never);
  const inline: Record<string, string> = {};
  for (const [name, value] of Object.entries(props.style ?? {})) {
    inline[name] = String(value);
  }
  const merged: Html.Style = { ...inline, ...style };
  const classed = element.class(props.className);
  return Object.values(merged).some(Boolean) ? classed.style(merged) : classed;
};

/**
 * The class of one `stylex.props` call, for an element whose styles are all
 * static, such as an SVG shape, whose builder `withStyleX` does not take.
 */
export const classOf = (styles: stylex.StyleXArray<unknown>): string =>
  stylex.props(styles as never).className ?? "";

/** `listStyle` → `data-list-style`, as Astryx's `themeDataAttributeName`. */
const dataName = (prop: string): `data-${string}` =>
  `data-${prop.replaceAll(/(?<before>[a-z0-9])(?<upper>[A-Z])/gu, "$<before>-$<upper>").toLowerCase()}`;

/**
 * Astryx's `themeProps`: the stable class `astryx-<component>`, which the
 * theme's CSS targets, and each prop as a kebab-cased `data-*` attribute.
 * Nullish props are left out.
 */
export const withThemeProps = <B extends Styled<B>>(
  element: B,
  component: string,
  props: Readonly<Record<string, string | number | undefined>>,
): B => {
  const data: Record<`data-${string}`, string> = {};
  for (const [prop, value] of Object.entries(props)) {
    if (value !== undefined) data[dataName(prop)] = String(value);
  }
  return element.class(stableClassName(component)).attrs(data);
};

/** A built-in name's style, or `fallback`'s for a name a theme adds. */
export const styleNamed = <K extends string, V>(
  styles: Readonly<Record<K, V>>,
  name: string,
  fallback?: NoInfer<K>,
): V | undefined =>
  Object.hasOwn(styles, name)
    ? styles[name as K]
    : fallback === undefined
      ? undefined
      : styles[fallback];

/** Astryx's `isRenderable`, but `[]`, which Astryx draws, draws nothing. */
export const isRenderable = (input: unknown): boolean =>
  input !== undefined &&
  input !== null &&
  typeof input !== "boolean" &&
  input !== "" &&
  !(Array.isArray(input) && input.length === 0);

export const cssSize = <T extends SizeValue | undefined>(value: T) =>
  (typeof value === "number" ? `${String(value)}px` : value) as
    | string
    | Extract<T, undefined>;

export const boxSize = (props: {
  readonly width?: SizeValue | undefined;
  readonly height?: SizeValue | undefined;
  readonly maxWidth?: SizeValue | undefined;
  readonly minHeight?: SizeValue | undefined;
}) => ({
  width: cssSize(props.width),
  height: cssSize(props.height),
  maxWidth: cssSize(props.maxWidth),
  minHeight: cssSize(props.minHeight),
});

// Copied from Astryx 0.7.35 `Link/computeTargetAndRel.ts`: a new tab gets
// these tokens.
const BLANK_TARGET_REL_TOKENS = ["noopener", "noreferrer"] as const;

/** Astryx's `computeTargetAndRel`: a `_blank` link always gets `noopener noreferrer`. */
export const relFor = (target: string | undefined, rel: string | undefined) => {
  if (target !== "_blank") return rel;
  const tokens = rel?.split(/\s+/u).filter(Boolean) ?? [];
  const missing = BLANK_TARGET_REL_TOKENS.filter((t) => !tokens.includes(t));
  return [...tokens, ...missing].join(" ");
};

/**
 * Why a port leaves out an Astryx prop, after the rules for a difference in
 * #51: the prop needs React's runtime, Astryx's feature is out of the port's
 * scope, or Effect UI's kit or builder already does its job.
 */
export type OmissionRule = "react-runtime" | "out-of-scope" | "kit-owns-it";

export interface Omission {
  readonly rule: OmissionRule;
  readonly reason: string;
}

/**
 * The Astryx props one component leaves out, keyed by the name
 * `vp run astryx component <Name>` prints. Each port exports one as
 * `<Name>OmittedProps`, and `props.test.ts` fails on an Astryx prop the
 * component neither takes nor lists, and on a listed prop it takes or Astryx
 * no longer has.
 */
export type OmittedProps = Readonly<Record<string, Omission>>;

/** The omissions many ports share, for the same reason everywhere. */
export const sharedOmissions = {
  children: {
    rule: "kit-owns-it",
    reason: "The caller chains `.children(...)` on the returned builder.",
  },
  className: {
    rule: "kit-owns-it",
    reason:
      "A class goes on the returned builder; `xstyle` takes StyleX styles.",
  },
  style: {
    rule: "kit-owns-it",
    reason: "An inline style goes on the returned builder.",
  },
  ref: {
    rule: "react-runtime",
    reason: "A React ref; the returned builder is the element.",
  },
} as const satisfies OmittedProps;

/**
 * A popup's `collisionPadding`: `own`, plus the `inset` of the nearest
 * `LayerProvider`. The default 16px comes from Astryx's `--spacing-4` viewport
 * gutter. A port whose caller can set `collisionPadding` passes that as `own`,
 * after it spreads the caller's props.
 */
export const layerGutter = (
  scope: Scope | undefined,
  own: Positioning.CollisionPadding = 16,
): Positioning.CollisionPadding => {
  const inset = scope?.layerInset;
  if (inset === undefined) return own;
  const {
    top = 0,
    right = 0,
    bottom = 0,
    left = 0,
  } = typeof own === "number"
    ? { top: own, right: own, bottom: own, left: own }
    : own;
  return {
    top: top + inset.top,
    right: right + inset.right,
    bottom: bottom + inset.bottom,
    left: left + inset.left,
  };
};
