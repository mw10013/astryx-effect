import { Tokenizer } from "astryx-effect/Tokenizer.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const PEOPLE = [
  { value: "ada", label: "Ada Lovelace" },
  { value: "grace", label: "Grace Hopper" },
];
const VALUE = PEOPLE.map(({ value }) => value);

export const TokenizerStates = Html.component({
  name: "TokenizerStates",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    VStack(h, { gap: 4, width: 360 }).children(
      Tokenizer(h, {
        key: "read-only",
        label: "Authors",
        hasClear: true,
        props: { items: PEOPLE, value: VALUE, readOnly: true },
      }),
      Tokenizer(h, {
        key: "disabled",
        label: "Approvers",
        description: "Only an admin can change them",
        hasClear: true,
        props: { items: PEOPLE, value: VALUE, disabled: true },
      }),
    ),
});
