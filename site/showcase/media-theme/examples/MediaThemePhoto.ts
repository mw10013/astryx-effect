import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { AspectRatio } from "astryx-effect/AspectRatio.ts";
import { Button } from "astryx-effect/Button.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { ImageMode } from "astryx-effect/ImageMode.ts";
import { MediaTheme } from "astryx-effect/MediaTheme.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

const photo = (sky: string, sun: string, hill: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64" preserveAspectRatio="xMidYMid slice"><rect width="96" height="64" fill="${sky}"/><circle cx="74" cy="16" r="7" fill="${sun}"/><path d="M0 44 30 26 58 46 78 34 96 46V64H0Z" fill="${hill}"/></svg>`,
  )}`;

const PLACES = [
  {
    src: photo("#312E81", "#FDE68A", "#1E1B4B"),
    alt: "A dark ridge under a violet sky",
    title: "Ridge at dusk",
    detail: "6 km, moderate",
  },
  {
    src: photo("#E0F2FE", "#FDE047", "#BBF7D0"),
    alt: "Pale green hills under a morning sky",
    title: "Meadow at dawn",
    detail: "3 km, easy",
  },
] as const;

const styles = stylex.create({
  frame: { width: 288 },
  photo: { height: "100%", objectFit: "cover", width: "100%" },
  caption: {
    bottom: 0,
    insetInlineStart: 0,
    padding: spacingVars["--spacing-4"],
    position: "absolute",
  },
});

export const MediaThemePhoto = <M>(h: Html.H<M>) =>
  HStack(h, { gap: 4, wrap: "wrap", hAlign: "center" }).children(
    ...PLACES.map(({ src, alt, title, detail }) =>
      ImageMode(h, {
        key: title,
        props: { src, region: { x: 0, y: 0.5, width: 1, height: 0.5 } },
        view: ({ mode, image }) =>
          AspectRatio(h, { ratio: 3 / 2, xstyle: styles.frame }, [
            image(h.img.attr("alt", alt)).class(
              stylex.props(styles.photo).className,
            ),
            MediaTheme(h, {
              key: title,
              mode: mode ?? "dark",
              view: (own) =>
                VStack(own, { gap: 1, xstyle: styles.caption }).children(
                  Heading(own, { level: 3 }).children(title),
                  Text(own, { type: "supporting" }).children(detail),
                  Button(own, { label: "View trail" }),
                ),
            }),
          ]),
      }),
    ),
  );
