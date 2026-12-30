import { Citation } from "astryx-effect/Citation.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

export const CitationSources = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 3 }).children(
    Text(h, { as: "p" }).children(
      "Use the workspace templates to start a new screen.",
      Citation(h, {
        number: 1,
        source: {
          title: "Page templates",
          url: "/templates",
          icon: Icon(h, { icon: "moreHorizontal", size: "xsm" }),
        },
      }),
    ),
    Text(h, { as: "p" }).children(
      "The theme showcase includes light and dark palettes. ",
      Citation(h, {
        number: 2,
        variant: "number",
        source: { title: "Theme Showcase", url: "/templates/theme-showcase" },
      }),
    ),
  );
