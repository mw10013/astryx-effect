import { Card } from "astryx-effect/Card.ts";
import {
  Layout,
  LayoutContent,
  LayoutFooter,
  LayoutHeader,
} from "astryx-effect/Layout.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

const ENTRIES = Array.from(
  { length: 12 },
  (_, index) => `Build ${String(120 - index)} passed`,
);

export const LayoutFill = <M>(h: Html.H<M>) =>
  Card(h, { padding: 0, width: 420, height: 280 }).children(
    Layout(h, {
      header: LayoutHeader(
        h,
        { hasDivider: true, padding: 4 },
        Text(h, { type: "label", weight: "semibold" }).children("Build log"),
      ),
      content: LayoutContent(h, { padding: 4, label: "Builds" })
        .attr("tabindex", "0")
        .children(
          VStack(h, { gap: 2 }).children(
            ENTRIES.map((entry) =>
              Text(h, { type: "supporting" }).children(entry),
            ),
          ),
        ),
      footer: LayoutFooter(
        h,
        { hasDivider: true, padding: 4 },
        Text(h, { type: "supporting", color: "secondary" }).children(
          "12 builds today",
        ),
      ),
    }),
  );
