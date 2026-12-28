import { Card } from "astryx-effect/Card.ts";
import {
  CollapsibleGroup,
  CollapsibleGroupItem,
} from "astryx-effect/CollapsibleGroup.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const SECTIONS = [
  { value: "general", label: "General", body: "Name, language and time zone." },
  { value: "alerts", label: "Alerts", body: "Email, push and quiet hours." },
];

const CollapsibleGroupCardsMessage = UiSchema.TaggedEnum({
  Toggled: { open: Schema.Array(Schema.String) },
});

export const CollapsibleGroupCards = Html.component({
  name: "CollapsibleGroupCards",
  model: Schema.Struct({ open: Schema.Array(Schema.String) }),
  message: CollapsibleGroupCardsMessage,
}).make({
  init: () => ({ open: ["general"] }),
  update: ($, { open }) => $.evolve({ open: () => open }),
  view: (h, model) =>
    VStack(h, { gap: 2, width: 360 }).children(
      CollapsibleGroup(
        h,
        {
          props: { value: model.open },
          onEmit: {
            Toggled: ({ value }) =>
              CollapsibleGroupCardsMessage.Toggled({ open: value }),
          },
        },
        (group) =>
          SECTIONS.map(({ value, label, body }) =>
            Card(h).children(
              CollapsibleGroupItem(h, {
                key: value,
                group,
                props: { value },
                trigger: label,
                children: body,
              }),
            ),
          ),
      ),
    ),
});
