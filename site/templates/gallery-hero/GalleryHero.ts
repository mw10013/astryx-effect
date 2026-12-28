import { radiusVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { AspectRatio } from "astryx-effect/AspectRatio.ts";
import { Button } from "astryx-effect/Button.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Grid } from "astryx-effect/Grid.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Layout, LayoutContent } from "astryx-effect/Layout.ts";
import { Text } from "astryx-effect/Text.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import { ArrowRight as ArrowRightSvg } from "lucide-static";

const ArrowRight = svg(ArrowRightSvg);

const PLACEHOLDER_URL =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%20preserveAspectRatio%3D%22xMidYMid%20slice%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.12%22%2F%3E%3Cg%20transform%3D%22translate%28200%20150%29%22%20fill%3D%22none%22%20stroke%3D%22%23808080%22%20stroke-opacity%3D%220.55%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%22-44%22%20y%3D%22-44%22%20width%3D%2288%22%20height%3D%2288%22%20rx%3D%2216%22%2F%3E%3Ccircle%20cx%3D%2218%22%20cy%3D%22-18%22%20r%3D%222.5%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.55%22%20stroke%3D%22none%22%2F%3E%3Cpath%20d%3D%22M-34%2030%20L-8%200%20L10%2018%20L20%208%20L34%2024%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E";

const PICTURES = [
  { src: PLACEHOLDER_URL, alt: "Colorful home interior with vibrant decor" },
  {
    src: PLACEHOLDER_URL,
    alt: "Colorful lifestyle portrait with natural lighting",
  },
  { src: PLACEHOLDER_URL, alt: "Colorful lifestyle scene with warm tones" },
];

const styles = stylex.create({
  picture: { borderRadius: radiusVars["--radius-container"] },
  // Copied from Astryx 0.7.35 `utils/rtlStyles.ts`.
  mirror: {
    transform: { default: null, ':is([dir="rtl"] *)': "scaleX(-1)" },
  },
});

const Message = UiSchema.TaggedEnum({
  PressedLink: { label: Schema.String },
});

export const GalleryHero = Html.component({
  name: "GalleryHero",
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
      content: LayoutContent(h, { role: "main", padding: 6 }).children(
        VStack(h, { gap: 10 }).children(
          VStack(h, { gap: 6, hAlign: "center" }).children(
            VStack(h, { gap: 3, hAlign: "center" }).children(
              Heading(h, {
                level: 1,
                type: "display-2",
                justify: "center",
                textWrap: "balance",
              }).children("Little joys, everywhere you go"),
              Text(h, {
                type: "body",
                color: "secondary",
                justify: "center",
                textWrap: "balance",
              }).children(
                "Sometimes all it takes is one small thing to turn your whole day around.",
              ),
            ),
            HStack(h, { gap: 3 }).children(
              Button(h, {
                label: "Get started",
                variant: "primary",
                href: "#",
                endContent: Icon(h, {
                  icon: ArrowRight,
                  size: "sm",
                  color: "inherit",
                  xstyle: styles.mirror,
                }),
              }).on("click", Message.PressedLink({ label: "Get started" }), {
                preventDefault: true,
              }),
              Button(h, {
                label: "Learn more",
                variant: "secondary",
                href: "#",
              }).on("click", Message.PressedLink({ label: "Learn more" }), {
                preventDefault: true,
              }),
            ),
          ),
          Grid(h, {
            columns: { minWidth: 200, repeat: "fit" },
            gap: 4,
          }).children(
            PICTURES.map(({ src, alt }) =>
              AspectRatio(
                h,
                { ratio: 4 / 5, fit: "cover", xstyle: styles.picture },
                h.img.attr("src", src).attr("alt", alt),
              ),
            ),
          ),
        ),
      ),
    }),
});
