import { TransferListSelector } from "astryx-effect/TransferListSelector.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const OPTIONS = [
  { value: "name", label: "Name", isTransferDisabled: true },
  { value: "status", label: "Status" },
  { value: "owner", label: "Owner" },
  { value: "due", label: "Due date" },
  { value: "revenue", label: "Revenue" },
];

const TransferListSelectorColumnsMessage = UiSchema.TaggedEnum({
  Chose: { value: Schema.Array(Schema.String) },
});

export const TransferListSelectorColumns = Html.component({
  name: "TransferListSelectorColumns",
  model: Schema.Struct({ value: Schema.Array(Schema.String) }),
  message: TransferListSelectorColumnsMessage,
}).make({
  init: () => ({ value: ["name", "status"] }),
  update: (_$, { value }) => ({ value }),
  view: (h, model) =>
    TransferListSelector(h, {
      label: "Columns",
      width: 280,
      options: OPTIONS,
      hasSearch: true,
      props: { value: model.value, reorderable: true },
      onEmit: ({ value }) =>
        TransferListSelectorColumnsMessage.Chose({ value }),
    }),
});
