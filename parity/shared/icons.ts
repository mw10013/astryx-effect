/**
 * The glyphs both parity pages register. By default each page applies the
 * neutral theme's icons. With `?icons=marker`, each page registers one marker
 * glyph for every name instead, so a port that draws anything but the
 * registry's glyph differs from Astryx.
 */
import { fallbackIcons } from "#astryx-effect/fallbackIcons.ts";
import { svg } from "#astryx-effect/glyph.ts";
import type { IconName, NamespacedIconName } from "#astryx-effect/icons.ts";

// `test/parity-cases.test.ts` loads the pages in Node, which has no location.
const search = typeof location === "undefined" ? "" : location.search;

export const ICONS =
  new URLSearchParams(search).get("icons") === "marker" ? "marker" : "neutral";

/**
 * Lopsided, so a glyph drawn turned or flipped differs too. Its edges are
 * straight and upright, so a box drawn a fraction of a pixel apart blurs
 * them no more than it blurs text.
 */
export const MARKER = svg(
  '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2 2h20v6H8v14H2z" /><path d="M14 14h8v8h-8z" /></svg>',
);

/** Every name Astryx resolves, the namespaced one a port draws included. */
export const MARKER_NAMES = Object.keys(fallbackIcons) as readonly (
  | IconName
  | NamespacedIconName
)[];
