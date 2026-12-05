import { Selector } from "astryx-effect/Selector.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const PLANS = [
  { value: "free", label: "Free" },
  { value: "team", label: "Team" },
];

export const SelectorStates = Html.component({
  name: "SelectorStates",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    VStack(h, { gap: 4, width: 280 }).children(
      Selector(h, {
        key: "read-only",
        label: "Current plan",
        props: { items: PLANS, value: "team", readOnly: true },
      }),
      Selector(h, {
        key: "disabled",
        label: "Next plan",
        description: "Only an owner can change it",
        props: { items: PLANS, value: "free", disabled: true },
      }),
    ),
});
