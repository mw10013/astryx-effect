/**
 * `defineTheme`: Astryx's, with this package's glyphs for `icons` and view
 * functions for `indicators`, where Astryx takes React nodes and components.
 * Its stylesheet's text is made when first asked for.
 *
 * Left out: `componentIcons`, which picks a name's glyph per component slot.
 */

import type { IconName } from "@astryxdesign/core/Icon";
import type { IconSize } from "@astryxdesign/core/Icon/IconSize.stylex";
import type {
  IndicatorFamily,
  IndicatorMap,
  IndicatorName,
  IndicatorSize,
  IndicatorState,
} from "@astryxdesign/core/Indicator";
import {
  type DefineThemeInput as AstryxInput,
  defineTheme as defineAstryxTheme,
  type DefinedTheme,
  generateThemeCSS,
} from "@astryxdesign/core/theme";
import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import type { Glyph } from "./glyph.ts";
import { listedRequest, type NamespacedIconName } from "./icons.ts";

export interface GlyphRequest {
  readonly size: IconSize;
  /** The `Icon`'s `variant`, when the theme lists it in `iconVariants`. */
  readonly variant?: string | undefined;
}

/** A glyph, or a function that picks one. `null` draws nothing. */
export type ThemeGlyph = Glyph | ((request: GlyphRequest) => Glyph | null);

/** A theme's glyphs by meaning, any of them left out. */
export type ThemeIcons = Readonly<
  Partial<Record<IconName | NamespacedIconName, ThemeGlyph>>
>;

export interface IndicatorProps<F extends IndicatorFamily = IndicatorFamily> {
  readonly state: IndicatorState<F>;
  /** `md` by default. */
  readonly size?: IndicatorSize | undefined;
  readonly isDisabled?: boolean | undefined;
}

/**
 * Draws a control's state. It is decoration, which the control around it hides
 * from assistive technology.
 */
export type Indicator<F extends IndicatorFamily = IndicatorFamily> = <M>(
  h: Html.H<M>,
  props: IndicatorProps<F>,
) => View.Content<M>;

/** A theme's drawings by indicator name, each for its family's states. */
export type ThemeIndicators = {
  readonly [N in IndicatorName]?: Indicator<IndicatorMap[N]>;
};

interface Replaced {
  readonly icons?: ThemeIcons | undefined;
  readonly indicators?: ThemeIndicators | undefined;
}

type StylesheetSource =
  | { readonly __built: true; readonly css?: undefined }
  | { readonly __built?: undefined; readonly css: () => string };

/**
 * A theme: from `defineTheme`, or `builtTheme` for one that ships its own
 * stylesheet.
 */
export type ThemeDefinition = Omit<
  DefinedTheme,
  | "icons"
  | "__icons"
  | "__iconEntryVariants"
  | "indicators"
  | "componentIcons"
  | "__componentIcons"
  | "__built"
> &
  Replaced &
  StylesheetSource;

export type DefineThemeInput = Omit<
  AstryxInput,
  "icons" | "indicators" | "componentIcons" | "extends"
> &
  Replaced & {
    /** The theme to start from. */
    readonly extends?: ThemeDefinition | undefined;
  };

/**
 * `app` is the layer prefix the consuming app gives its StyleX rules. The first
 * sheet that names the layers sets their order, and this one can come first.
 */
const LAYERS = "@layer reset, astryx-base, app, astryx-theme;";

/**
 * `icons` with each function held to the variants of the theme that defines it,
 * which a theme that extends it keeps.
 */
const boundTo = (
  listed: readonly string[] | undefined,
  icons: ThemeIcons | undefined,
): ThemeIcons =>
  Object.fromEntries(
    Object.entries(icons ?? {}).map(([name, entry]) => [
      name,
      typeof entry === "function"
        ? (request: GlyphRequest) => entry(listedRequest(listed, request))
        : entry,
    ]),
  );

/** `theme` as Astryx's own functions take it, without the parts React draws. */
export const astryxThemeOf = ({
  icons: _icons,
  indicators: _indicators,
  css: _css,
  __built: isBuilt,
  ...theme
}: ThemeDefinition): DefinedTheme =>
  isBuilt === true ? { ...theme, __built: true } : theme;

const cssOf = (theme: DefinedTheme): string => {
  const { prose, component } = generateThemeCSS(theme);
  return [
    LAYERS,
    prose === "" ? "" : `@layer reset {\n${prose}\n}`,
    component === "" ? "" : `@layer astryx-theme {\n${component}\n}`,
  ]
    .filter((part) => part !== "")
    .join("\n");
};

/**
 * A theme built by `astryx theme build`, such as `neutralTheme` from
 * `@astryxdesign/theme-neutral/built`, whose `theme.css` the app imports. Its
 * icons and indicators are React's, so `own` takes this package's:
 * `builtTheme(neutralTheme, { icons: neutralIcons })`.
 */
export const builtTheme = (
  theme: DefinedTheme,
  own: Replaced = {},
): ThemeDefinition => {
  const { __built: isBuilt, ...rest } = theme;
  if (isBuilt !== true)
    throw new Error(
      `builtTheme("${theme.name}") takes a theme's built entry, such as "@astryxdesign/theme-neutral/built". Make any other theme with astryx-effect's defineTheme.`,
    );
  return {
    ...rest,
    icons: boundTo(rest.iconVariants, own.icons),
    indicators: own.indicators,
    __built: true,
  };
};

/** Makes a theme of `input`. Call it once per theme, in a module. */
export const defineTheme = ({
  icons,
  indicators,
  extends: base,
  ...input
}: DefineThemeInput): ThemeDefinition => {
  const theme = defineAstryxTheme({
    ...input,
    ...(base === undefined ? {} : { extends: astryxThemeOf(base) }),
  });
  const { __built: _, ...rest } = theme;
  let css: string | undefined;
  return {
    ...rest,
    icons: { ...base?.icons, ...boundTo(theme.iconVariants, icons) },
    indicators: { ...base?.indicators, ...indicators },
    css: () => (css ??= cssOf(theme)),
  };
};
