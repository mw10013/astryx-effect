import { radiusVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { AspectRatio } from "astryx-effect/AspectRatio.ts";
import { Button } from "astryx-effect/Button.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { Grid } from "astryx-effect/Grid.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Layout, LayoutContent } from "astryx-effect/Layout.ts";
import { Text } from "astryx-effect/Text.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const PLACEHOLDER_URL =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%20preserveAspectRatio%3D%22xMidYMid%20slice%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.12%22%2F%3E%3Cg%20transform%3D%22translate%28200%20150%29%22%20fill%3D%22none%22%20stroke%3D%22%23808080%22%20stroke-opacity%3D%220.55%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%22-44%22%20y%3D%22-44%22%20width%3D%2288%22%20height%3D%2288%22%20rx%3D%2216%22%2F%3E%3Ccircle%20cx%3D%2218%22%20cy%3D%22-18%22%20r%3D%222.5%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.55%22%20stroke%3D%22none%22%2F%3E%3Cpath%20d%3D%22M-34%2030%20L-8%200%20L10%2018%20L20%208%20L34%2024%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E";

const PICTURES = [
  { src: PLACEHOLDER_URL, alt: "Colorful lifestyle scene" },
  { src: PLACEHOLDER_URL, alt: "Colorful lifestyle horizontal" },
  { src: PLACEHOLDER_URL, alt: "Colorful lifestyle vertical" },
  { src: PLACEHOLDER_URL, alt: "Colorful home interior" },
  { src: PLACEHOLDER_URL, alt: "Colorful home scene" },
  { src: PLACEHOLDER_URL, alt: "Colorful home vertical" },
  { src: PLACEHOLDER_URL, alt: "Colorful lifestyle wide" },
  { src: PLACEHOLDER_URL, alt: "Colorful lifestyle detail" },
  { src: PLACEHOLDER_URL, alt: "Colorful lifestyle portrait" },
];

const STATS = [
  { value: "12k+", label: "Photos" },
  { value: "350+", label: "Projects" },
  { value: "8yrs", label: "Experience" },
];

const styles = stylex.create({
  picture: { borderRadius: radiusVars["--radius-element"] },
});

const Message = UiSchema.TaggedEnum({
  PressedLink: { label: Schema.String },
});

export const SideGallery = Html.component({
  name: "SideGallery",
  model: Schema.Null,
  message: Message,
}).make({
  init: () => null,
  update: {
    PressedLink: ($, { label }) =>
      $.send(
        ToastProvider,
        showToast({
          body: `Demo: ${label} would open here`,
          uniqueID: label,
        }),
      ),
  },
  view: (h) =>
    Layout(h, {
      height: "fill",
      contentWidth: 1400,
      content: LayoutContent(h, { role: "main", padding: 6 }).children(
        Grid(h, {
          columns: { minWidth: 360, max: 2, repeat: "fit" },
          gap: 8,
          align: "center",
        }).children(
          VStack(h, { gap: 6, vAlign: "center" }).children(
            VStack(h, { gap: 3 }).children(
              Text(h, {
                type: "supporting",
                color: "secondary",
                weight: "semibold",
              }).children("COLORFUL"),
              Heading(h, { level: 1 }).children(
                "Make every day a little more delightful, one small detail at a time.",
              ),
              Text(h, { type: "body", color: "secondary" }).children(
                "The smallest details are the ones that matter most. A little color that catches your eye and makes you pause; that's what turns an ordinary day into something worth remembering.",
              ),
            ),
            HStack(h, { gap: 3, vAlign: "center" }).children(
              Button(h, {
                label: "Explore",
                variant: "primary",
                href: "#",
              }).on("click", Message.PressedLink({ label: "Explore" }), {
                preventDefault: true,
              }),
            ),
            VStack(h, { gap: 4 }).children(
              Divider(h),
              HStack(h, { gap: 6 }).children(
                STATS.map(({ value, label }) =>
                  VStack(h, { gap: 0 }).children(
                    Text(h, { type: "large", weight: "bold" }).children(value),
                    Text(h, {
                      type: "supporting",
                      color: "secondary",
                    }).children(label),
                  ),
                ),
              ),
            ),
          ),
          Grid(h, { columns: 3, gap: 3 }).children(
            PICTURES.map(({ src, alt }) =>
              AspectRatio(
                h,
                { ratio: 1, fit: "cover", xstyle: styles.picture },
                h.img.attr("src", src).attr("alt", alt),
              ),
            ),
          ),
        ),
      ),
    }),
});
