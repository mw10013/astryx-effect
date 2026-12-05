import { Collapsible } from "astryx-effect/Collapsible.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const CollapsibleDisabled = Html.component({
  name: "CollapsibleDisabled",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    VStack(h, { width: 360 }).children(
      Collapsible(h, {
        props: { open: false, disabled: true },
        trigger: "Billing (admins only)",
        children: "Invoices and payment methods.",
      }),
    ),
});
