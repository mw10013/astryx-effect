import { TransferListSelector } from "astryx-effect/TransferListSelector.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const OPTIONS = [
  { value: "us", label: "United States", group: "Americas" },
  { value: "br", label: "Brazil", group: "Americas" },
  { value: "eu", label: "European Union", group: "Europe" },
  { value: "uk", label: "United Kingdom", group: "Europe" },
  { value: "jp", label: "Japan", group: "Asia Pacific" },
];

const TransferListSelectorStagedMessage = UiSchema.TaggedEnum({
  Chose: { value: Schema.Array(Schema.String) },
});

export const TransferListSelectorStaged = Html.component({
  name: "TransferListSelectorStaged",
  model: Schema.Struct({ value: Schema.Array(Schema.String) }),
  message: TransferListSelectorStagedMessage,
}).make({
  init: () => ({ value: ["eu"] }),
  update: (_$, { value }) => ({ value }),
  view: (h, model) =>
    TransferListSelector(h, {
      label: "Regions",
      width: 280,
      options: OPTIONS,
      commitBehavior: "staged",
      hasSelectAll: true,
      hasClear: true,
      props: { value: model.value, invalid: model.value.length === 0 },
      error: "Choose at least one region",
      onEmit: ({ value }) => TransferListSelectorStagedMessage.Chose({ value }),
    }),
});
