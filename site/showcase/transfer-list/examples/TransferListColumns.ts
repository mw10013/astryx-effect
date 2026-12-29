import { TransferList } from "astryx-effect/TransferList.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const COLUMNS = [
  {
    value: "name",
    label: "Name",
    isTransferDisabled: true,
    disabledMessage: "Every row shows its name",
  },
  { value: "status", label: "Status" },
  { value: "owner", label: "Owner" },
  { value: "created", label: "Created", group: "Dates" },
  { value: "updated", label: "Last updated", group: "Dates" },
  { value: "due", label: "Due", group: "Dates" },
  { value: "plan", label: "Plan", group: "Billing" },
  { value: "revenue", label: "Revenue", group: "Billing" },
];

const TransferListColumnsMessage = UiSchema.TaggedEnum({
  ChoseColumns: { value: Schema.Array(Schema.String) },
});

export const TransferListColumns = Html.component({
  name: "TransferListColumns",
  model: Schema.Struct({ columns: Schema.Array(Schema.String) }),
  message: TransferListColumnsMessage,
}).make({
  init: () => ({ columns: ["name", "status", "due"] }),
  update: (_$, { value }) => ({ columns: value }),
  view: (h, model) =>
    VStack(h, { width: "100%" }).children(
      TransferList(h, {
        label: "Table columns",
        description: "The table shows them in this order.",
        options: COLUMNS,
        selectedLabel: "Shown",
        availableLabel: "Hidden",
        hasSearch: true,
        hasClear: true,
        hasSelectAll: true,
        handleRevealBehavior: "adaptive",
        props: { value: model.columns, reorderable: true },
        onEmit: ({ value }) =>
          TransferListColumnsMessage.ChoseColumns({ value }),
      }),
    ),
});
