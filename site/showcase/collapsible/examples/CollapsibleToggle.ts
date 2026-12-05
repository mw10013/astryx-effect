import { Collapsible } from "astryx-effect/Collapsible.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const CollapsibleToggleMessage = UiSchema.TaggedEnum({
  Toggled: { open: Schema.Boolean },
});

export const CollapsibleToggle = Html.component({
  name: "CollapsibleToggle",
  model: Schema.Struct({ open: Schema.Boolean }),
  message: CollapsibleToggleMessage,
}).make({
  init: () => ({ open: false }),
  update: ($, { open }) => $.evolve({ open: () => open }),
  view: (h, model) =>
    VStack(h, { width: 360 }).children(
      Collapsible(h, {
        props: { open: model.open },
        onEmit: {
          Toggled: ({ open }) => CollapsibleToggleMessage.Toggled({ open }),
          Settled: () => undefined,
        },
        trigger: "Shipping details",
        children: Text(h, { color: "secondary" }).children(
          "Orders ship within two business days. Tracking arrives by email once the parcel leaves the warehouse.",
        ),
      }),
    ),
});
