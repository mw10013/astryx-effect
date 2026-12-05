import { Switch } from "astryx-effect/Switch.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Row = Schema.Literals(["small", "start", "spread"]);

const SwitchLayoutMessage = UiSchema.TaggedEnum({
  Toggled: { row: Row, checked: Schema.Boolean },
});

export const SwitchLayout = Html.component({
  name: "SwitchLayout",
  model: Schema.Struct({
    small: Schema.Boolean,
    start: Schema.Boolean,
    spread: Schema.Boolean,
  }),
  message: SwitchLayoutMessage,
}).make({
  init: () => ({ small: true, start: false, spread: true }),
  update: ($, { row, checked }) => ({ ...$.model, [row]: checked }),
  view: (h, model) =>
    VStack(h, { gap: 4, width: 320 }).children(
      Switch(h, {
        key: "small",
        label: "Small",
        size: "sm",
        props: { checked: model.small },
        onToggle: ({ checked }) =>
          SwitchLayoutMessage.Toggled({ row: "small", checked }),
      }),
      Switch(h, {
        key: "start",
        label: "Label first",
        labelPosition: "start",
        props: { checked: model.start },
        onToggle: ({ checked }) =>
          SwitchLayoutMessage.Toggled({ row: "start", checked }),
      }),
      Switch(h, {
        key: "spread",
        label: "Spread across the row",
        labelPosition: "start",
        labelSpacing: "spread",
        props: { checked: model.spread },
        onToggle: ({ checked }) =>
          SwitchLayoutMessage.Toggled({ row: "spread", checked }),
      }),
    ),
});
