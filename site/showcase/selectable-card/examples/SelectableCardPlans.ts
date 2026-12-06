import { HStack } from "astryx-effect/HStack.ts";
import { SelectableCard } from "astryx-effect/SelectableCard.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const ADD_ONS = [
  { id: "backup", name: "Backups", detail: "Nightly, kept 30 days." },
  { id: "sync", name: "Sync", detail: "Every device, every folder." },
  { id: "share", name: "Sharing", detail: "Links with expiry dates." },
] as const;

const SelectableCardPlansMessage = UiSchema.TaggedEnum({
  ToggledAddOn: { id: Schema.String, checked: Schema.Boolean },
});

export const SelectableCardPlans = Html.component({
  name: "SelectableCardPlans",
  model: Schema.Struct({ selected: Schema.Array(Schema.String) }),
  message: SelectableCardPlansMessage,
}).make({
  init: () => ({ selected: ["sync"] }),
  update: {
    ToggledAddOn: ($, { id, checked }) =>
      $.evolve({
        selected: (selected) =>
          checked
            ? [...selected, id]
            : selected.filter((other) => other !== id),
      }),
  },
  view: (h, model) =>
    HStack(h, { gap: 3, wrap: "wrap", hAlign: "center" }).children(
      ...ADD_ONS.map(({ id, name, detail }) =>
        SelectableCard(
          h,
          {
            key: id,
            label: name,
            width: 180,
            props: { checked: model.selected.includes(id) },
            onEmit: {
              Toggled: ({ checked }) =>
                SelectableCardPlansMessage.ToggledAddOn({ id, checked }),
            },
          },
          VStack(h, { gap: 1 }).children(
            Text(h, { type: "label" }).children(name),
            Text(h, { type: "supporting" }).children(detail),
          ),
        ),
      ),
    ),
});
