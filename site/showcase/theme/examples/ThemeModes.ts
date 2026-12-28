import { neutralTheme } from "@astryxdesign/theme-neutral/built";
import { Card } from "astryx-effect/Card.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { neutralIcons } from "astryx-effect/neutralIcons.ts";
import { Text } from "astryx-effect/Text.ts";
import { builtTheme, Theme } from "astryx-effect/Theme.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

// The page imports `@astryxdesign/theme-neutral/theme.css`.
const neutral = builtTheme(neutralTheme, { icons: neutralIcons });

const MODES = [
  { mode: "light", note: "Light on any page" },
  { mode: "dark", note: "Dark on any page" },
  { mode: "system", note: "Follows the page" },
] as const;

export const ThemeModes = <M>(h: Html.H<M>) =>
  HStack(h, { gap: 4, wrap: "wrap", hAlign: "center" }).children(
    ...MODES.map(({ mode, note }) =>
      Theme(h, {
        key: mode,
        theme: neutral,
        mode,
        view: (own) =>
          Card(own).children(
            VStack(own, { gap: 1 }).children(
              Heading(own, { level: 3 }).children(mode),
              Text(own, { type: "supporting" }).children(note),
            ),
          ),
      }),
    ),
  );
