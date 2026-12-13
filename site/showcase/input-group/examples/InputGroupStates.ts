import { Button } from "astryx-effect/Button.ts";
import { InputGroup, InputGroupText } from "astryx-effect/InputGroup.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const InputGroupStates = Html.component({
  name: "InputGroupStates",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    VStack(h, { gap: 4, width: 320 }).children(
      (["sm", "md", "lg"] as const).map((size) =>
        InputGroup(
          h,
          { key: size, label: `Website (${size})`, size, props: {} },
          (group) => [
            InputGroupText(h, { children: "https://" }),
            TextInput(h, {
              label: "Domain",
              props: { value: "example.com" },
              inputGroup: group,
            }),
          ],
        ),
      ),
      InputGroup(
        h,
        {
          key: "disabled",
          label: "Discount",
          description: "Locked while the order ships",
          props: { disabled: true },
        },
        (group) => [
          TextInput(h, {
            label: "Code",
            props: { value: "SPRING24" },
            inputGroup: group,
          }),
          Button(h, { label: "Apply", inputGroup: group }),
        ],
      ),
      InputGroup(
        h,
        {
          key: "weight",
          label: "Weight",
          status: { type: "warning", message: "Heavier than most parcels" },
          props: {},
        },
        (group) => [
          TextInput(h, {
            label: "Kilograms",
            props: { value: "32" },
            inputGroup: group,
          }),
          InputGroupText(h, { children: "kg" }),
        ],
      ),
    ),
});
