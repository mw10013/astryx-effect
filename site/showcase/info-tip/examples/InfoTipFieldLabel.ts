import { HStack } from "astryx-effect/HStack.ts";
import { InfoTip } from "astryx-effect/InfoTip.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const InfoTipFieldLabelMessage = UiSchema.TaggedEnum({
  ChangedSku: { value: Schema.String },
});

export const InfoTipFieldLabel = Html.component({
  name: "InfoTipFieldLabel",
  model: Schema.Struct({ sku: Schema.String }),
  message: InfoTipFieldLabelMessage,
}).make({
  init: () => ({ sku: "" }),
  update: ($, { value }) => $.evolve({ sku: () => value }),
  view: (h, model) =>
    VStack(h, { gap: 1 }).children(
      HStack(h, { gap: 0.5, vAlign: "center" }).children(
        Text(h, { type: "label" }).children("SKU"),
        InfoTip(h, {
          content: "Editors can change the SKU; viewers cannot.",
          label: "About the SKU",
        }),
      ),
      TextInput(h, {
        label: "SKU",
        isLabelHidden: true,
        width: 240,
        props: { value: model.sku },
        onUpdate: ({ value }) => InfoTipFieldLabelMessage.ChangedSku({ value }),
      }),
    ),
});
