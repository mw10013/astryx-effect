import {
  borderVars,
  colorVars,
  radiusVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { dragStyles, PanEvent, PanPoint, TrackPan } from "astryx-effect/Pan.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";

const NOTES = [
  { title: "Interviews", text: "Five people, 30 minutes each", x: 24, y: 24 },
  { title: "Findings", text: "Setup takes too long", x: 280, y: 96 },
  { title: "Idea", text: "Start from a template", x: 90, y: 230 },
  { title: "Sketches", text: "Three ways to pick one", x: 560, y: 40 },
  { title: "Test", text: "Try the second with two teams", x: 420, y: 280 },
  { title: "Ship", text: "Behind a flag in week 12", x: 680, y: 250 },
];

const LEAST = { x: -580, y: -100 };
const MOST = { x: 0, y: 0 };
const STEP = 80;
const START = { x: 0, y: 0 };

const styles = stylex.create({
  board: {
    position: "relative",
    height: 320,
    overflow: "hidden",
    borderRadius: radiusVars["--radius-container"],
    borderWidth: borderVars["--border-width"],
    borderStyle: "solid",
    borderColor: colorVars["--color-border"],
    backgroundColor: colorVars["--color-background-muted"],
    cursor: { default: "grab", ":active": "grabbing" },
  },
  notes: { position: "absolute", width: 900, height: 420 },
  note: (left: number, top: number) => ({
    position: "absolute",
    width: 200,
    left,
    top,
  }),
});

const BoardMessage = UiSchema.TaggedEnum({
  Panned: { event: PanEvent },
  PressedKey: { key: Schema.String },
  PressedStart: {},
});

const clamp = (value: number, axis: "x" | "y") =>
  Math.min(Math.max(value, LEAST[axis]), MOST[axis]);

const ARROWS: Readonly<Record<string, typeof PanPoint.Type>> = {
  ArrowLeft: { x: STEP, y: 0 },
  ArrowRight: { x: -STEP, y: 0 },
  ArrowUp: { x: 0, y: STEP },
  ArrowDown: { x: 0, y: -STEP },
};

export const GesturesBoard = Html.component({
  name: "GesturesBoard",
  model: Schema.Struct({ position: PanPoint }),
  message: BoardMessage,
}).make({
  init: () => ({ position: START }),
  update: {
    Panned: ($, { event }) =>
      event._tag === "Released" ? $.set({ position: event.rest }) : $.model,
    PressedKey: ($, { key }) =>
      $.evolve({
        position: ({ x, y }) => ({
          x: clamp(x + (ARROWS[key]?.x ?? 0), "x"),
          y: clamp(y + (ARROWS[key]?.y ?? 0), "y"),
        }),
      }),
    PressedStart: ($) => $.set({ position: START }),
  },
  view: (h, { position }) => {
    const board = stylex.props(styles.board);
    const notes = stylex.props(styles.notes, dragStyles.moves);
    return VStack(h, {
      gap: 3,
      width: 480,
      maxWidth: "100%",
    }).children(
      h.div
        .class(board.className)
        .attr("role", "group")
        .attr("aria-label", "Research board. Arrow keys move it.")
        .attr("tabindex", "0")
        .on(
          "keydown",
          ({ key }) =>
            ARROWS[key] === undefined
              ? undefined
              : BoardMessage.PressedKey({ key }),
          { preventDefault: true },
        )
        .onMount(
          TrackPan({ position, release: "coast", min: LEAST, max: MOST }).pipe(
            Mount.map((event) => BoardMessage.Panned({ event })),
          ),
        )
        .children(
          h.div.class(notes.className).children(
            NOTES.map((note) =>
              Card(h, {
                padding: 3,
                xstyle: styles.note(note.x, note.y),
              }).children(
                Heading(h, { level: 4 }).children(note.title),
                Text(h, { color: "secondary" }).children(note.text),
              ),
            ),
          ),
        ),
      HStack(h, {}).children(
        Button(h, {
          label: "Back to the start",
          size: "sm",
          onPress: BoardMessage.PressedStart(),
        }),
      ),
    );
  },
});
