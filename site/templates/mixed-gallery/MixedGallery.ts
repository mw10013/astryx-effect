import {
  radiusVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { AspectRatio } from "astryx-effect/AspectRatio.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { Layout, LayoutContent } from "astryx-effect/Layout.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const PLACEHOLDER_URL =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%20preserveAspectRatio%3D%22xMidYMid%20slice%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.12%22%2F%3E%3Cg%20transform%3D%22translate%28200%20150%29%22%20fill%3D%22none%22%20stroke%3D%22%23808080%22%20stroke-opacity%3D%220.55%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%22-44%22%20y%3D%22-44%22%20width%3D%2288%22%20height%3D%2288%22%20rx%3D%2216%22%2F%3E%3Ccircle%20cx%3D%2218%22%20cy%3D%22-18%22%20r%3D%222.5%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.55%22%20stroke%3D%22none%22%2F%3E%3Cpath%20d%3D%22M-34%2030%20L-8%200%20L10%2018%20L20%208%20L34%2024%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E";

const HERO = { src: PLACEHOLDER_URL, alt: "Going places" };

const TILES = [
  { src: PLACEHOLDER_URL, alt: "Being free" },
  { src: PLACEHOLDER_URL, alt: "Getting it done" },
  { src: PLACEHOLDER_URL, alt: "Finding calm" },
  { src: PLACEHOLDER_URL, alt: "Making memories" },
];

const NARROW = "@container gallery (max-width: 720px)";

const styles = stylex.create({
  page: { containerType: "inline-size", containerName: "gallery" },
  grid: {
    display: "grid",
    gap: spacingVars["--spacing-3"],
    gridTemplateColumns: {
      default: "repeat(3, minmax(0, 1fr))",
      [NARROW]: "minmax(0, 1fr)",
    },
  },
  picture: { borderRadius: radiusVars["--radius-element"] },
  hero: {
    gridColumn: { default: "span 2", [NARROW]: "1 / -1" },
    aspectRatio: { default: "3 / 1", [NARROW]: "3 / 2" },
  },
});

export const MixedGallery = Html.component({
  name: "MixedGallery",
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: ($) => $.model,
  view: (h) =>
    Layout(h, {
      height: "fill",
      contentWidth: 1400,
      content: LayoutContent(h, { role: "main", padding: 6 }).children(
        VStack(h, { gap: 6, xstyle: styles.page }).children(
          VStack(h, { gap: 2, hAlign: "center" }).children(
            Heading(h, { level: 1, justify: "center" }).children(
              "Make every day a little more delightful, one detail at a time.",
            ),
            Text(h, { type: "body", justify: "center" }).children(
              "We believe the smallest details are the ones that matter most. That's what turns an ordinary day into something worth remembering.",
            ),
          ),
          h.div.class(stylex.props(styles.grid).className ?? "").children(
            AspectRatio(
              h,
              {
                ratio: 3,
                fit: "cover",
                xstyle: [styles.picture, styles.hero],
              },
              h.img.attr("src", HERO.src).attr("alt", HERO.alt),
            ),
            TILES.map(({ src, alt }) =>
              AspectRatio(
                h,
                { ratio: 3 / 2, fit: "cover", xstyle: styles.picture },
                h.img.attr("src", src).attr("alt", alt),
              ),
            ),
          ),
        ),
      ),
    }),
});
