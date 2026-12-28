import { assert, describe, it } from "@effect/vitest";

import type { Glyph } from "./glyph.ts";
import { themeGlyphOf } from "./icons.ts";
import { withScope } from "./scope.ts";
import { themeOf } from "./Theme.ts";
import {
  defineTheme,
  type GlyphRequest,
  type ThemeDefinition,
} from "./themeDefinition.ts";

const requestAsGlyph = ({ size, variant }: GlyphRequest): Glyph => ({
  attrs: { told: `${size} ${variant ?? "none"}` },
  nodes: [],
});

const asked = (theme: ThemeDefinition, variant?: string) =>
  themeGlyphOf(withScope({}, { theme }), "close", { size: "sm", variant })
    ?.attrs.told;

const base = defineTheme({
  name: "base",
  tokens: { "--color-accent": "#123456" },
  iconVariants: ["filled"],
  icons: { close: requestAsGlyph },
});

describe("defineTheme", () => {
  it("writes its stylesheet with the app's layer below the theme's", () => {
    const css = base.css?.() ?? "";
    assert.isTrue(
      css.startsWith("@layer reset, astryx-base, app, astryx-theme;"),
    );
    assert.include(css, '[data-astryx-theme="base"]');
    assert.include(css, "#123456");
    assert.strictEqual(base.css?.(), css);
  });

  it("tells a glyph function only the variants its theme lists", () => {
    assert.strictEqual(asked(base, "filled"), "sm filled");
    assert.strictEqual(asked(base, "outline"), "sm none");
    assert.strictEqual(asked(base), "sm none");
  });

  it("keeps an inherited function to the variants of the theme it came from", () => {
    const child = defineTheme({
      name: "child",
      extends: base,
      iconVariants: ["outline", "filled"],
    });
    assert.strictEqual(asked(child, "filled"), "sm filled");
    assert.strictEqual(asked(child, "outline"), "sm none");
    assert.strictEqual(child.tokens["--color-accent"], "#123456");
  });

  it("keeps a theme's local tokens and authored sides for its values", () => {
    const theme = defineTheme({
      name: "tide",
      localTokens: { "--tide-ink": ["#111111", "#eeeeee"] },
      tokens: {
        "--color-accent": "var(--tide-ink)",
        "--color-border": ["rgb(1, 2, 3)", "hsl(4, 5%, 6%)"],
      },
    });
    for (const extended of [
      theme,
      defineTheme({ name: "tide-child", extends: theme }),
    ]) {
      const { token } = themeOf(
        withScope({}, { theme: extended, scheme: "dark" }),
      );
      assert.strictEqual(token("--color-accent"), "#eeeeee");
      assert.strictEqual(token("--color-border"), "hsl(4, 5%, 6%)");
      assert.strictEqual(token("--tide-ink"), "");
    }
  });
});
