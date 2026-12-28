import {
  colorVars,
  radiusVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Button } from "astryx-effect/Button.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { MediaTheme } from "astryx-effect/MediaTheme.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

const styles = stylex.create({
  surface: {
    borderRadius: radiusVars["--radius-container"],
    padding: spacingVars["--spacing-4"],
  },
  ink: { backgroundColor: "#1E1B4B" },
  paper: { backgroundColor: "#FEF3C7" },
  page: { backgroundColor: colorVars["--color-background-muted"] },
});

const SURFACES = [
  { name: "Ink", xstyle: styles.ink },
  { name: "Paper", xstyle: styles.paper },
  { name: "The page's own", xstyle: styles.page },
];

export const MediaThemeAuto = <M>(h: Html.H<M>) =>
  HStack(h, { gap: 4, wrap: "wrap", hAlign: "center" }).children(
    ...SURFACES.map(({ name, xstyle }) =>
      h.div.class(stylex.props(styles.surface, xstyle).className).children(
        MediaTheme(h, {
          key: name,
          mode: "auto",
          view: (own) =>
            VStack(own, { gap: 2 }).children(
              Text(own, { type: "label" }).children(name),
              Button(own, { label: "Save", variant: "ghost" }),
            ),
        }),
      ),
    ),
  );
