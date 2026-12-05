/**
 * Glyphs by meaning, as Astryx's icon registry resolves them: a glyph
 * registered with `registerIcons`, else Astryx's built-in fallback. Astryx
 * checks the active theme's table first; here the app registers its theme's
 * table instead, once, in a module that both its server and client entries
 * import. One table serves the whole process.
 */

import type { IconName } from "@astryxdesign/core/Icon";

import { fallbackIcons } from "./fallbackIcons.ts";
import type { Glyph } from "./glyph.ts";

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

/** The glyph a meaning draws: registered, else Astryx's fallback. */
export const glyphOf = (
  name: IconName | NamespacedIconName,
): Glyph | undefined => registered[name] ?? fallbacks[name];
