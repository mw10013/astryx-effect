import { CheckboxInput } from "astryx-effect/CheckboxInput.ts";
import { Fieldset } from "astryx-effect/Fieldset.ts";
import { Selector } from "astryx-effect/Selector.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const COUNTRIES = [
  { value: "ca", label: "Canada" },
  { value: "us", label: "United States" },
];

const FieldsetDisabledMessage = UiSchema.TaggedEnum({
  ToggledSame: { isSame: Schema.Boolean },
});

export const FieldsetDisabled = Html.component({
  name: "FieldsetDisabled",
  model: Schema.Struct({ isSame: Schema.Boolean }),
  message: FieldsetDisabledMessage,
}).make({
  init: () => ({ isSame: true }),
  update: ($, { isSame }) => $.evolve({ isSame: () => isSame }),
  view: (h, { isSame }) =>
    VStack(h, { gap: 6, width: 320 }).children(
      CheckboxInput(h, {
        label: "Bill to the shipping address",
        props: { checked: isSame },
        onEmit: {
          Toggled: ({ checked }) =>
            FieldsetDisabledMessage.ToggledSame({ isSame: checked }),
        },
      }),
      Fieldset(h, { label: "Billing address", props: { disabled: isSame } }, [
        TextInput(h, {
          key: "street",
          label: "Street",
          props: { value: "12 Harbour Road" },
        }),
        TextInput(h, {
          key: "city",
          label: "City",
          props: { value: "Halifax" },
        }),
        Selector(h, {
          key: "country",
          label: "Country",
          props: { items: COUNTRIES, value: "ca" },
        }),
      ]),
    ),
});
