import { radiusVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { AspectRatio } from "astryx-effect/AspectRatio.ts";
import { Center } from "astryx-effect/Center.ts";
import { Grid } from "astryx-effect/Grid.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { Layout, LayoutContent } from "astryx-effect/Layout.ts";
import { Section } from "astryx-effect/Section.ts";
import { makeTabList } from "astryx-effect/TabList.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const PLACEHOLDER_URL =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%20preserveAspectRatio%3D%22xMidYMid%20slice%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.12%22%2F%3E%3Cg%20transform%3D%22translate%28200%20150%29%22%20fill%3D%22none%22%20stroke%3D%22%23808080%22%20stroke-opacity%3D%220.55%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%22-44%22%20y%3D%22-44%22%20width%3D%2288%22%20height%3D%2288%22%20rx%3D%2216%22%2F%3E%3Ccircle%20cx%3D%2218%22%20cy%3D%22-18%22%20r%3D%222.5%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.55%22%20stroke%3D%22none%22%2F%3E%3Cpath%20d%3D%22M-34%2030%20L-8%200%20L10%2018%20L20%208%20L34%2024%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E";

const Filter = Schema.Literals(["all", "lifestyle", "scene", "home"]);
type Filter = typeof Filter.Type;

const FilterTabList = makeTabList({ value: Filter });

const FILTER_TABS = [
  { value: "all", label: "All" },
  { value: "lifestyle", label: "Lifestyle" },
  { value: "scene", label: "Scenery" },
  { value: "home", label: "Home" },
] as const;

interface Picture {
  readonly src: string;
  readonly alt: string;
  readonly category: Exclude<Filter, "all">;
}

const PICTURES: readonly Picture[] = [
  { src: PLACEHOLDER_URL, alt: "Moody scene landscape", category: "scene" },
  {
    src: PLACEHOLDER_URL,
    alt: "Moody lifestyle portrait",
    category: "lifestyle",
  },
  { src: PLACEHOLDER_URL, alt: "Moody home interior", category: "home" },
  { src: PLACEHOLDER_URL, alt: "Moody scene vista", category: "scene" },
  { src: PLACEHOLDER_URL, alt: "Moody lifestyle scene", category: "lifestyle" },
  {
    src: PLACEHOLDER_URL,
    alt: "Moody lifestyle horizontal",
    category: "lifestyle",
  },
  { src: PLACEHOLDER_URL, alt: "Moody scene vertical", category: "scene" },
  { src: PLACEHOLDER_URL, alt: "Moody home vertical", category: "home" },
  { src: PLACEHOLDER_URL, alt: "Moody home horizontal", category: "home" },
  { src: PLACEHOLDER_URL, alt: "Moody scene vertical", category: "scene" },
];

const styles = stylex.create({
  intro: { textAlign: "center" },
  picture: { borderRadius: radiusVars["--radius-container"] },
});

const Message = UiSchema.TaggedEnum({ SelectedFilter: { filter: Filter } });

export const ClassicGallery = Html.component({
  name: "ClassicGallery",
  model: Schema.Struct({ filter: Filter }),
  message: Message,
}).make({
  init: () => ({ filter: "all" as const }),
  update: {
    SelectedFilter: ($, { filter }) => $.evolve({ filter: () => filter }),
  },
  view: (h, { filter }) =>
    Layout(h, {
      height: "fill",
      content: LayoutContent(h, { role: "main", padding: 0 }).children(
        Center(h, { axis: "horizontal" }).children(
          VStack(h, {
            gap: 8,
            width: "100%",
            maxWidth: 1200,
            paddingInline: 6,
            paddingBlock: 8,
          }).children(
            Center(h, { axis: "horizontal" }).children(
              Section(
                h,
                { variant: "transparent", maxWidth: 680, padding: 0 },
                VStack(h, {
                  gap: 4,
                  hAlign: "center",
                  xstyle: styles.intro,
                }).children(
                  VStack(h, { gap: 2, hAlign: "center" }).children(
                    Heading(h, { level: 1 }).children(
                      "Make every day a little more delightful, one detail at a time.",
                    ),
                    Text(h, { type: "body", color: "secondary" }).children(
                      "We believe the smallest details are the ones that matter most. A little color, a thoughtful touch, a moment that catches your eye and makes you pause; that's what turns an ordinary day into something worth remembering.",
                    ),
                  ),
                  FilterTabList(
                    h,
                    {
                      "aria-label": "Filter pictures",
                      props: { value: filter },
                      onEmit: {
                        Selected: ({ value }) =>
                          Message.SelectedFilter({ filter: value }),
                      },
                    },
                    FILTER_TABS,
                  ),
                ),
              ),
            ),
            Grid(h, {
              columns: { minWidth: 260, repeat: "fit" },
              gap: 4,
            }).children(
              PICTURES.filter(
                ({ category }) => filter === "all" || category === filter,
              ).map(({ src, alt }) =>
                AspectRatio(
                  h,
                  { ratio: 3 / 2, fit: "cover", xstyle: styles.picture },
                  h.img.attr("src", src).attr("alt", alt),
                ),
              ),
            ),
          ),
        ),
      ),
    }),
});
