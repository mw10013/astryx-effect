import { Card } from "astryx-effect/Card.ts";
import { Code } from "astryx-effect/Code.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { defineTheme, Theme, themeOf } from "astryx-effect/Theme.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

const lagoon = defineTheme({
  name: "lagoon",
  tokens: { "--color-accent": ["#0F766E", "#5EEAD4"] },
});

export const ThemeTokenValues = <M>(h: Html.H<M>) =>
  HStack(h, { gap: 4, wrap: "wrap", hAlign: "center" }).children(
    ...(["light", "dark"] as const).map((mode) =>
      Theme(h, {
        key: mode,
        theme: lagoon,
        mode,
        view: (own) => {
          const theme = themeOf(own);
          return Card(own).children(
            VStack(own, { gap: 1 }).children(
              Text(own, { type: "label" }).children(
                `${theme.name}, ${theme.mode}`,
              ),
              Code(own).children(theme.token("--color-accent")),
            ),
          );
        },
      }),
    ),
  );
