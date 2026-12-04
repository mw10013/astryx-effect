import { stableClassName } from "@astryxdesign/core/naming";
import * as stylex from "@stylexjs/stylex";
import type * as Html from "effect/ui/html/Html";

/** The builder `h[tag].class(...)` returns, as `h.div.class(...)` does. */
export type ElementOf<M, T extends Html.ContainerTag> = Html.Element<
  M,
  never,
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
interface Styled<B> {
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
