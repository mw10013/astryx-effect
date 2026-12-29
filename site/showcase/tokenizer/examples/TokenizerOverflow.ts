import { Text } from "astryx-effect/Text.ts";
import { Tokenizer } from "astryx-effect/Tokenizer.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Combobox from "effect/ui/kit/Combobox";
import * as UiSchema from "effect/ui/UiSchema";

const REGIONS = [
  { value: "eu-west", label: "Europe West" },
  { value: "eu-north", label: "Europe North" },
  { value: "us-east", label: "US East" },
  { value: "us-west", label: "US West" },
  { value: "ap-south", label: "Asia South" },
  { value: "sa-east", label: "South America East" },
];

const TokenizerOverflowMessage = UiSchema.TaggedEnum({
  PickedRegions: { value: Combobox.ComboboxValue },
});

export const TokenizerOverflow = Html.component({
  name: "TokenizerOverflow",
  model: Schema.Struct({ regions: Combobox.ComboboxValue }),
  message: TokenizerOverflowMessage,
}).make({
  init: () => ({ regions: REGIONS.slice(0, 5).map(({ value }) => value) }),
  update: ($, { value }) => $.evolve({ regions: () => value }),
  view: (h, { regions }) =>
    VStack(h, { gap: 4, width: "100%", maxWidth: 320 }).children(
      ...(
        [
          ["unfocusedInline", "Deploy to", "The next field moves down."],
          ["unfocusedLayer", "Replicate to", "This line stays where it is."],
        ] as const
      ).map(([tokenOverflowBehavior, label, note]) =>
        VStack(h, { gap: 1 }).children(
          Tokenizer(h, {
            key: tokenOverflowBehavior,
            label,
            tokenOverflowBehavior,
            hasClear: true,
            props: { items: REGIONS, value: regions },
            onEmit: {
              Picked: ({ value }) =>
                TokenizerOverflowMessage.PickedRegions({ value }),
            },
          }),
          Text(h, { type: "supporting", color: "secondary" }).children(note),
        ),
      ),
    ),
});
