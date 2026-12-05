import * as stylex from "@stylexjs/stylex";
import { AppShell } from "astryx-effect/AppShell.ts";
import { Banner } from "astryx-effect/Banner.ts";
import { Card } from "astryx-effect/Card.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const styles = stylex.create({ frame: { height: 320 } });

export const AppShellBanner = Html.component({
  name: "AppShellBanner",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    Card(h, { padding: 0, width: 640 }).children(
      AppShell(h, {
        xstyle: styles.frame,
        variant: "section",
        contentPadding: 6,
        banner: Banner(h, {
          status: "warning",
          title: "Scheduled maintenance",
          description: "Sync pauses Sunday from 02:00 to 03:00 UTC.",
          container: "section",
        }),
        topNav: HStack(h, { paddingInline: 4, paddingBlock: 3 }).children(
          Text(h, { type: "label", weight: "semibold" }).children("Acme"),
        ),
        children: Text(h, { color: "secondary" }).children(
          "The banner sits above the top nav, inside the header.",
        ),
      }),
    ),
});
