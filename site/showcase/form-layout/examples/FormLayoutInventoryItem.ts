import { Button } from "astryx-effect/Button.ts";
import { FormLayout } from "astryx-effect/FormLayout.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { NumberInput } from "astryx-effect/NumberInput.ts";
import { Selector } from "astryx-effect/Selector.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextArea } from "astryx-effect/TextArea.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Select from "effect/ui/kit/Select";
import * as UiSchema from "effect/ui/UiSchema";

const CATEGORIES = [
  { value: "tops", label: "Tops" },
  { value: "outerwear", label: "Outerwear" },
  { value: "accessories", label: "Accessories" },
];

const FormLayoutInventoryItemMessage = UiSchema.TaggedEnum({
  ChangedName: { value: Schema.String },
  ChangedSku: { value: Schema.String },
  ChangedQuantity: { value: Schema.NullOr(Schema.Number) },
  ChangedPrice: { value: Schema.NullOr(Schema.Number) },
  PickedCategory: { value: Select.SelectValue },
  ChangedNotes: { value: Schema.String },
  Saved: {},
});

export const FormLayoutInventoryItem = Html.component({
  name: "FormLayoutInventoryItem",
  model: Schema.Struct({
    name: Schema.String,
    sku: Schema.String,
    quantity: Schema.NullOr(Schema.Number),
    price: Schema.NullOr(Schema.Number),
    category: Select.SelectValue,
    notes: Schema.String,
    saved: Schema.NullOr(Schema.String),
  }),
  message: FormLayoutInventoryItemMessage,
}).make({
  init: () => ({
    name: "Waxed jacket",
    sku: "WJ-0142",
    quantity: 12,
    price: 189,
    category: "outerwear",
    notes: "",
    saved: null,
  }),
  update: {
    ChangedName: ($, { value }) => $.evolve({ name: () => value }),
    ChangedSku: ($, { value }) => $.evolve({ sku: () => value }),
    ChangedQuantity: ($, { value }) => $.evolve({ quantity: () => value }),
    ChangedPrice: ($, { value }) => $.evolve({ price: () => value }),
    PickedCategory: ($, { value }) => $.evolve({ category: () => value }),
    ChangedNotes: ($, { value }) => $.evolve({ notes: () => value }),
    Saved: ($) => $.evolve({ saved: () => $.model.name }),
  },
  view: (h, model) =>
    FormLayout(h, { defaultOptionality: "required" }, (form) => [
      TextInput(h, {
        key: "name",
        label: "Name",
        formLayout: form,
        props: { value: model.name, invalid: model.name.trim() === "" },
        error: "Enter a name",
        onUpdate: ({ value }) =>
          FormLayoutInventoryItemMessage.ChangedName({ value }),
      }),
      FormLayout(h, { direction: "horizontal" }).children(
        TextInput(h, {
          key: "sku",
          label: "SKU",
          formLayout: form,
          props: { value: model.sku },
          onUpdate: ({ value }) =>
            FormLayoutInventoryItemMessage.ChangedSku({ value }),
        }),
        NumberInput(h, {
          key: "quantity",
          label: "Quantity",
          formLayout: form,
          props: { value: model.quantity, min: 0, step: 1 },
          onEmit: {
            Updated: ({ value }) =>
              FormLayoutInventoryItemMessage.ChangedQuantity({ value }),
            Committed: () => undefined,
          },
        }),
        NumberInput(h, {
          key: "price",
          label: "Price",
          formLayout: form,
          props: {
            value: model.price,
            min: 0,
            step: 0.5,
            locale: "en-US",
            format: { style: "currency", currency: "USD" },
          },
          onEmit: {
            Updated: ({ value }) =>
              FormLayoutInventoryItemMessage.ChangedPrice({ value }),
            Committed: () => undefined,
          },
        }),
      ),
      Selector(h, {
        key: "category",
        label: "Category",
        formLayout: form,
        props: { items: CATEGORIES, value: model.category },
        onEmit: {
          Picked: ({ value }) =>
            FormLayoutInventoryItemMessage.PickedCategory({ value }),
        },
      }),
      TextArea(h, {
        key: "notes",
        label: "Notes",
        isOptional: true,
        formLayout: form,
        rows: 3,
        props: { value: model.notes },
        onUpdate: ({ value }) =>
          FormLayoutInventoryItemMessage.ChangedNotes({ value }),
      }),
      HStack(h, { gap: 3, vAlign: "center" }).children(
        Button(h, {
          label: "Save item",
          variant: "primary",
          onPress: FormLayoutInventoryItemMessage.Saved(),
        }),
        model.saved !== null &&
          Text(h, { type: "supporting" }).children(`Saved ${model.saved}`),
      ),
    ]),
});
