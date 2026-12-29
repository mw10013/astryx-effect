import {
  colorVars,
  radiusVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Button } from "astryx-effect/Button.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { List } from "astryx-effect/List.ts";
import {
  dragStyles,
  SnapPointsEvent,
  snapStartStyle,
  TrackSnapPoints,
} from "astryx-effect/SnapPoints.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";

const STOPS = [
  { label: "Harbor Street", description: "Now, platform 2" },
  { label: "Old Market", description: "4 min" },
  { label: "University", description: "9 min" },
  { label: "Botanic Garden", description: "14 min" },
];

/** How far down the panel rests: whole, by half, and only its header. */
const SNAP_POINTS = [0, 110, 216] as const;
const HEADER_ONLY = 2;

const styles = stylex.create({
  frame: {
    position: "relative",
    width: 360,
    maxWidth: "100%",
    height: 360,
    overflow: "hidden",
    borderRadius: radiusVars["--radius-container"],
    backgroundColor: colorVars["--color-background-muted"],
  },
  line: { padding: spacingVars["--spacing-4"] },
  panel: {
    position: "absolute",
    insetInline: 0,
    bottom: 0,
    height: 290,
    padding: spacingVars["--spacing-3"],
    boxSizing: "border-box",
    borderStartStartRadius: radiusVars["--radius-container"],
    borderStartEndRadius: radiusVars["--radius-container"],
    backgroundColor: colorVars["--color-background-surface"],
  },
  grabBar: {
    alignSelf: "center",
    width: 36,
    height: 4,
    borderRadius: radiusVars["--radius-full"],
    backgroundColor: colorVars["--color-border-emphasized"],
  },
});

const PanelMessage = UiSchema.TaggedEnum({
  Dragged: { event: SnapPointsEvent },
  PressedToggle: {},
});

export const GesturesPanel = Html.component({
  name: "GesturesPanel",
  model: Schema.Struct({ index: Schema.Number }),
  message: PanelMessage,
}).make({
  init: () => ({ index: 1 }),
  update: {
    Dragged: ($, { event }) =>
      event._tag === "Released" ? $.set({ index: event.index }) : $.model,
    PressedToggle: ($) =>
      $.evolve({ index: (index) => (index === 0 ? HEADER_ONLY : 0) }),
  },
  view: (h, { index }) => {
    const frame = stylex.props(styles.frame);
    const stops = { axis: "y", snapPoints: SNAP_POINTS, index } as const;
    const panel = stylex.props(styles.panel, dragStyles.moves);
    return h.div.class(frame.className).children(
      VStack(h, { gap: 1, xstyle: styles.line }).children(
        Heading(h, { level: 4 }).children("Line 7"),
        Text(h, { color: "secondary" }).children("Every 5 minutes"),
      ),
      h.div
        .class(panel.className)
        .style(snapStartStyle(stops))
        .onMount(
          TrackSnapPoints(stops).pipe(
            Mount.map((event) => PanelMessage.Dragged({ event })),
          ),
        )
        .children(
          VStack(h, { gap: 2 }).children(
            h.div.class(stylex.props(styles.grabBar).className),
            HStack(h, { justify: "between", align: "center" }).children(
              Heading(h, { level: 4 }).children("Next stops"),
              Button(h, {
                label: index === 0 ? "Show less" : "Show all",
                size: "sm",
                variant: "ghost",
                onPress: PanelMessage.PressedToggle(),
              }),
            ),
            List(h, { hasDividers: true }, STOPS),
          ),
        ),
    );
  },
});
