import { Button } from "astryx-effect/Button.ts";
import { makeSegmentedControl } from "astryx-effect/SegmentedControl.ts";
import {
  showToast,
  ToastProvider,
  ToastViewport,
} from "astryx-effect/Toast.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Position = Schema.Literals([
  "topStart",
  "topEnd",
  "bottomStart",
  "bottomEnd",
]);
const PositionControl = makeSegmentedControl({ value: Position });

const PingButtonMessage = UiSchema.TaggedEnum({ PressedPing: {} });

const PingButton = Html.component({
  name: "PingButton",
  model: Schema.Struct({ count: Schema.Number }),
  message: PingButtonMessage,
}).make({
  init: () => ({ count: 0 }),
  // Each toast has its own id, so they stack.
  update: ($) =>
    $.evolve({ count: $.model.count + 1 }).send(
      ToastProvider,
      showToast({
        body: `Toast ${String($.model.count + 1)}`,
        uniqueID: `position-${String($.model.count + 1)}`,
      }),
    ),
  view: (h) =>
    Button(h, {
      label: "Show toast",
      onPress: PingButtonMessage.PressedPing(),
    }),
});

const ToastPositionMessage = UiSchema.TaggedEnum({
  PickedPosition: { value: Position },
});

export const ToastPosition = Html.component({
  name: "ToastPosition",
  model: Schema.Struct({ position: Position }),
  message: ToastPositionMessage,
}).make({
  init: () => ({ position: "topEnd" as const }),
  update: ($, { value }) => $.evolve({ position: () => value }),
  view: (h, model) =>
    ToastViewport(h, {
      position: model.position,
      maxVisible: 3,
      view: () =>
        VStack(h, { gap: 4, hAlign: "start" }).children(
          PositionControl(
            h,
            {
              key: "position",
              label: "Position",
              props: { value: model.position },
              onEmit: {
                Picked: ({ value }) =>
                  ToastPositionMessage.PickedPosition({ value }),
              },
            },
            [
              { value: "topStart", label: "Top start" },
              { value: "topEnd", label: "Top end" },
              { value: "bottomStart", label: "Bottom start" },
              { value: "bottomEnd", label: "Bottom end" },
            ],
          ),
          PingButton(h, {}),
        ),
    }),
});
