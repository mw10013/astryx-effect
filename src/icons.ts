/**
 * Glyphs by meaning, as Astryx's icon registry resolves them: the nearest
 * `Theme`'s, else one registered with `registerIcons`, else Astryx's built-in
 * fallback. The registered table serves the whole process, so an app calls
 * `registerIcons` once, in a module that both its server and client entries
 * import. A theme's table serves its own part of the page.
 */

import type { IconName } from "@astryxdesign/core/Icon";

import { fallbackIcons } from "./fallbackIcons.ts";
import type { Glyph } from "./glyph.ts";
import { scopeOf } from "./scope.ts";
import type { GlyphRequest } from "./themeDefinition.ts";

export type { IconName } from "@astryxdesign/core/Icon";
export type NamespacedIconName = `${string}:${string}`;

/** Glyphs by meaning, any of them left out. */
export type IconTable = Readonly<
  Partial<Record<IconName | NamespacedIconName, Glyph>>
>;

/** A theme's table, as Astryx's `IconRegistry` is: every name but `drag`. */
export type CompleteIconTable = Readonly<
  Record<Exclude<IconName, "drag">, Glyph>
> &
  IconTable;

const fallbacks: IconTable = fallbackIcons;
let registered: IconTable = {};

/** Overrides glyphs by meaning, merged over earlier calls, as Astryx's does. */
export const registerIcons = (table: IconTable) => {
  registered = { ...registered, ...table };
};

/** Drops every registered glyph. */
export const resetIcons = () => {
  registered = {};
};

/** The glyph a meaning draws outside a `Theme`. */
export const glyphOf = (
  name: IconName | NamespacedIconName,
): Glyph | undefined => registered[name] ?? fallbacks[name];

/** `request` without a variant that `listed` lacks. */
export const listedRequest = (
  listed: readonly string[] | undefined,
  { size, variant }: GlyphRequest,
): GlyphRequest =>
  variant !== undefined && listed?.includes(variant) === true
    ? { size, variant }
    : { size };

/** The glyph a meaning draws around `h`, or `null` where the theme draws none. */
export const themeGlyphOf = (
  h: object,
  name: IconName | NamespacedIconName,
  { size, variant }: GlyphRequest,
): Glyph | null | undefined => {
  const { theme } = scopeOf(h);
  const entry = theme?.icons?.[name];
  if (theme === undefined || entry === undefined) return glyphOf(name);
  if (typeof entry !== "function") return entry;
  return entry(listedRequest(theme.iconVariants, { size, variant }));
};
