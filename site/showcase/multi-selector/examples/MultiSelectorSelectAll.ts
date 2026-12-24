import { Button } from "astryx-effect/Button.ts";
import { MultiSelector } from "astryx-effect/MultiSelector.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Combobox from "effect/ui/kit/Combobox";
import * as UiSchema from "effect/ui/UiSchema";

const COUNTRIES = ["Canada", "France", "Japan", "Mexico", "Norway"];

const MultiSelectorSelectAllMessage = UiSchema.TaggedEnum({
  PickedCountries: { value: Combobox.ComboboxValue },
  PressedSelectAll: {},
});

export const MultiSelectorSelectAll = Html.component({
  name: "MultiSelectorSelectAll",
  model: Schema.Struct({ countries: Combobox.ComboboxValue }),
  message: MultiSelectorSelectAllMessage,
}).make({
  init: () => ({ countries: ["Canada"] }),
  update: {
    PickedCountries: ($, { value }) => $.evolve({ countries: () => value }),
    PressedSelectAll: ($) => $.evolve({ countries: () => COUNTRIES }),
  },
  view: (h, model) =>
    VStack(h, { gap: 2, width: 320, hAlign: "start" }).children(
      MultiSelector(h, {
        label: "Ships to",
        options: COUNTRIES,
        hasClear: true,
        width: "100%",
        props: { value: model.countries },
        onEmit: {
          Picked: ({ value }) =>
            MultiSelectorSelectAllMessage.PickedCountries({ value }),
          RequestedInputValue: () => undefined,
        },
      }),
      Button(h, {
        label: "Select all",
        variant: "secondary",
        size: "sm",
        onPress: MultiSelectorSelectAllMessage.PressedSelectAll(),
      }),
    ),
});
