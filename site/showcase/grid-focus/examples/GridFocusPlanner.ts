import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { GridFocus } from "astryx-effect/GridFocus.ts";
import { Text } from "astryx-effect/Text.ts";
import { ToggleButton } from "astryx-effect/ToggleButton.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const SHIFTS = ["AM", "PM", "Eve"];

const slotsOf = (week: number) =>
  DAYS.map((day) =>
    SHIFTS.map((shift) => ({
      id: `Week ${String(week)}, ${day}, ${shift}`,
      name: `${day} ${shift}`,
      disabled: day === "Wed" && shift === "Eve",
    })),
  );

const styles = stylex.create({
  grid: {
    display: "flex",
    flexDirection: "column",
    gap: spacingVars["--spacing-1"],
  },
  row: {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: spacingVars["--spacing-1"],
  },
});

const GridFocusPlannerMessage = UiSchema.TaggedEnum({
  TurnedWeeks: { by: Schema.Number },
  ToggledShift: { id: Schema.String },
});

export const GridFocusPlanner = Html.component({
  name: "GridFocusPlanner",
  model: Schema.Struct({
    week: Schema.Number,
    taken: Schema.Array(Schema.String),
  }),
  message: GridFocusPlannerMessage,
}).make({
  init: () => ({
    week: 23,
    taken: ["Week 23, Tue, AM", "Week 23, Thu, PM"],
  }),
  update: {
    TurnedWeeks: ($, { by }) =>
      $.evolve({ week: (week) => Math.min(52, Math.max(1, week + by)) }),
    ToggledShift: ($, { id }) =>
      $.evolve({
        taken: (taken) =>
          taken.includes(id)
            ? taken.filter((other) => other !== id)
            : [...taken, id],
      }),
  },
  view: (h, model) => {
    const slots = slotsOf(model.week);
    return VStack(h, { gap: 2, width: "100%", maxWidth: 320 }).children(
      Text(h, { type: "label" }).children(
        `Shifts in week ${String(model.week)}`,
      ),
      GridFocus(h, {
        props: {
          cells: slots.flat().map(({ id, disabled }) => ({ id, disabled })),
          columns: SHIFTS.length,
          hasPageKeys: true,
        },
        onEmit: {
          PassedEdge: ({ edge }) =>
            GridFocusPlannerMessage.TurnedWeeks({
              by: edge === "after" ? 1 : -1,
            }),
          PressedPage: ({ direction, shift }) =>
            GridFocusPlannerMessage.TurnedWeeks({
              by: (direction === "next" ? 1 : -1) * (shift ? 4 : 1),
            }),
        },
        view: (grid) =>
          grid
            .grid(h.div.class(stylex.props(styles.grid).className))
            .attr("aria-label", "Shifts")
            .children(
              slots.map((row) =>
                grid
                  .row(h.div.class(stylex.props(styles.row).className))
                  .children(
                    row.map(({ id, name, disabled }) =>
                      grid.cell(h.div.key(id)).children(
                        ToggleButton(h, {
                          key: id,
                          label: id,
                          children: name,
                          element: grid.item(h.button, id),
                          props: {
                            pressed: model.taken.includes(id),
                            disabled,
                          },
                          onToggle: () =>
                            GridFocusPlannerMessage.ToggledShift({ id }),
                        }),
                      ),
                    ),
                  ),
              ),
            ),
      }),
    );
  },
});
