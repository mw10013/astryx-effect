import { MultiSelector } from "astryx-effect/MultiSelector.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Combobox from "effect/ui/kit/Combobox";
import * as UiSchema from "effect/ui/UiSchema";

const Display = Schema.Literals(["count", "labels", "badges"]);

const COLORS = ["Red", "Orange", "Yellow", "Green", "Blue"];

const MultiSelectorDisplaysMessage = UiSchema.TaggedEnum({
  PickedColors: { value: Combobox.ComboboxValue },
});

export const MultiSelectorDisplays = Html.component({
  name: "MultiSelectorDisplays",
  model: Schema.Struct({ colors: Combobox.ComboboxValue }),
  message: MultiSelectorDisplaysMessage,
}).make({
  init: () => ({ colors: ["Red", "Green", "Blue", "Yellow"] }),
  update: ($, { value }) => $.evolve({ colors: () => value }),
  view: (h, model) =>
    VStack(h, { gap: 4, width: 320 }).children(
      Display.literals.map((triggerDisplay) =>
        MultiSelector(h, {
          key: triggerDisplay,
          label: `Colors as ${triggerDisplay}`,
          options: COLORS,
          triggerDisplay,
          props: { value: model.colors },
          onEmit: {
            Picked: ({ value }) =>
              MultiSelectorDisplaysMessage.PickedColors({ value }),
            RequestedInputValue: () => undefined,
          },
        }),
      ),
    ),
});
