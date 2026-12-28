import * as stylex from "@stylexjs/stylex";
import { Outline } from "astryx-effect/Outline.ts";
import type * as Html from "effect/ui/html/Html";

const styles = stylex.create({ outline: { maxWidth: 240 } });

export const OutlineCompact = <M>(h: Html.H<M>) =>
  Outline(h, {
    density: "compact",
    activeId: "compact-tokens",
    xstyle: styles.outline,
    items: [
      { id: "compact-introduction", label: "Introduction", level: 2 },
      { id: "compact-concepts", label: "Core concepts", level: 2 },
      { id: "compact-tokens", label: "Tokens", level: 3 },
      { id: "compact-color", label: "Color", level: 4 },
      { id: "compact-resources", label: "Resources", level: 2 },
    ],
  });
