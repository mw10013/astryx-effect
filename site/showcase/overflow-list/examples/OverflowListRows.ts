import * as stylex from "@stylexjs/stylex";
import { Badge } from "astryx-effect/Badge.ts";
import { Card } from "astryx-effect/Card.ts";
import { OverflowList } from "astryx-effect/OverflowList.ts";
import type * as Html from "effect/ui/html/Html";

const styles = stylex.create({
  resizable: { resize: "horizontal", overflow: "hidden", minWidth: 120 },
});

const TAGS = [
  "Design",
  "Engineering",
  "Research",
  "Operations",
  "Support",
  "Finance",
  "Legal",
  "Marketing",
];

export const OverflowListRows = <M>(h: Html.H<M>) =>
  Card(h, {
    padding: 2,
    width: 240,
    maxWidth: "100%",
    xstyle: styles.resizable,
  }).children(
    OverflowList(
      h,
      {
        gap: 1,
        maxRows: 2,
        overflowRenderer: (hidden) =>
          Badge(h, { label: `+${String(hidden.length)}` }),
      },
      TAGS.map((tag) => ({
        value: tag,
        content: Badge(h, { label: tag, variant: "info" }),
      })),
    ),
  );
