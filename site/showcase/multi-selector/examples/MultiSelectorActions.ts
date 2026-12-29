import { MultiSelector } from "astryx-effect/MultiSelector.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Combobox from "effect/ui/kit/Combobox";
import * as UiSchema from "effect/ui/UiSchema";

const LABELS = [
  { value: "bug", label: "Bug" },
  { value: "regression", label: "Regression" },
  { value: "docs", label: "Docs" },
  { value: "good-first", label: "Good first issue" },
];

const MultiSelectorActionsMessage = UiSchema.TaggedEnum({
  PickedLabels: { value: Combobox.ComboboxValue },
  PressedDelete: { value: Schema.String },
});

export const MultiSelectorActions = Html.component({
  name: "MultiSelectorActions",
  model: Schema.Struct({
    deleted: Schema.Array(Schema.String),
    picked: Schema.Array(Schema.String),
  }),
  message: MultiSelectorActionsMessage,
}).make({
  init: () => ({ deleted: [], picked: ["bug"] }),
  update: {
    PickedLabels: ($, { value }) =>
      $.evolve({ picked: () => [value ?? []].flat() }),
    PressedDelete: ($, { value }) =>
      $.evolve({
        deleted: (deleted) => [...deleted, value],
        picked: (picked) => picked.filter((label) => label !== value),
      }),
  },
  view: (h, { deleted, picked }) =>
    VStack(h, { gap: 2, width: 280 }).children(
      MultiSelector(h, {
        label: "Labels",
        triggerDisplay: "badges",
        hasSearch: true,
        emptyText: "Every label is deleted",
        options: LABELS.filter(({ value }) => !deleted.includes(value)).map(
          (option) => ({
            ...option,
            action: { label: `Delete ${option.label}`, icon: "close" as const },
          }),
        ),
        props: { value: picked },
        onEmit: {
          Picked: ({ value }) =>
            MultiSelectorActionsMessage.PickedLabels({ value }),
          PressedAction: ({ value }) =>
            MultiSelectorActionsMessage.PressedDelete({ value }),
        },
      }),
      Text(h, { type: "supporting", color: "secondary" }).children(
        `Deleted: ${
          LABELS.filter(({ value }) => deleted.includes(value))
            .map(({ label }) => label)
            .join(", ") || "none"
        }`,
      ),
    ),
});
