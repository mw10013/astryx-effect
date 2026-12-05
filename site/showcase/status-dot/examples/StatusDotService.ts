import { Card } from "astryx-effect/Card.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { SegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { StatusDot } from "astryx-effect/StatusDot.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const STATES = {
  deploying: { variant: "accent", label: "Deploying", isPulsing: true },
  healthy: { variant: "success", label: "Healthy", isPulsing: false },
  degraded: { variant: "warning", label: "Degraded", isPulsing: true },
  down: { variant: "error", label: "Down", isPulsing: false },
} as const;

const State = Schema.Literals(["deploying", "healthy", "degraded", "down"]);

const StatusDotServiceMessage = UiSchema.TaggedEnum({
  PickedState: { value: Schema.String },
});

export const StatusDotService = Html.component({
  name: "StatusDotService",
  model: Schema.Struct({ state: State }),
  message: StatusDotServiceMessage,
}).make({
  init: () => ({ state: "deploying" as const }),
  update: ($, { value }) =>
    Schema.is(State)(value) ? $.evolve({ state: () => value }) : $.model,
  view: (h, model) => {
    const state = STATES[model.state];
    return VStack(h, { gap: 4, hAlign: "center" }).children(
      SegmentedControl(
        h,
        {
          key: "state",
          label: "Service state",
          props: { value: model.state },
          onEmit: {
            Picked: ({ value }) =>
              StatusDotServiceMessage.PickedState({ value }),
          },
        },
        [
          { value: "deploying", label: "Deploying" },
          { value: "healthy", label: "Healthy" },
          { value: "degraded", label: "Degraded" },
          { value: "down", label: "Down" },
        ],
      ),
      Card(h, { width: 320 }).children(
        HStack(h, { gap: 3, vAlign: "center" }).children(
          StatusDot(h, state),
          VStack(h, { gap: 0 }).children(
            Text(h, { type: "label" }).children("api.example.com"),
            Text(h, { type: "supporting", color: "secondary" }).children(
              state.isPulsing ? `${state.label}, pulsing` : state.label,
            ),
          ),
        ),
      ),
    );
  },
});
