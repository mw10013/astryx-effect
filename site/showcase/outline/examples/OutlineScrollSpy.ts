import * as stylex from "@stylexjs/stylex";
import { Grid } from "astryx-effect/Grid.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { Outline } from "astryx-effect/Outline.ts";
import { ScrollableArea } from "astryx-effect/ScrollableArea.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

const styles = stylex.create({ grid: { width: "100%" } });

const SECTIONS = [
  { id: "spy-plan", label: "Plan the upgrade", level: 2 },
  { id: "spy-backup", label: "Back up your data", level: 3 },
  { id: "spy-run", label: "Run the upgrade", level: 2 },
  { id: "spy-check", label: "Check the result", level: 2 },
];

const STEPS = [
  "Read the release notes, and pick a time when few people use the app.",
  "Tell your team when it starts and how long it takes.",
  "Keep this page open while you work, and follow the steps in order.",
  "Stop and ask for help if a step does not go as it says here.",
];

export const OutlineScrollSpy = <M>(h: Html.H<M>) =>
  Grid(h, {
    columns: { minWidth: 220, max: 2 },
    gap: 4,
    xstyle: styles.grid,
  }).children(
    Outline(h, { label: "Upgrade guide", items: SECTIONS }),
    ScrollableArea(
      h,
      { label: "Upgrade guide article", height: 240 },
      VStack(h, { gap: 6 }).children(
        SECTIONS.map(({ id, label }) =>
          VStack(h, { gap: 2 }).children(
            Heading(h, { level: 3 }).attr("id", id).children(label),
            STEPS.map((step) => Text(h, { as: "p" }).children(step)),
          ),
        ),
      ),
    ),
  );
