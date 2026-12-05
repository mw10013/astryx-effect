import { Selector } from "astryx-effect/Selector.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Select from "effect/ui/kit/Select";
import * as UiSchema from "effect/ui/UiSchema";

const REGIONS = [
  { value: "us-east", label: "US East" },
  { value: "eu-west", label: "EU West" },
  { value: "ap-south", label: "Asia Pacific South", disabled: true },
];

const SelectorPlaceholderMessage = UiSchema.TaggedEnum({
  PickedRegion: { value: Select.SelectValue },
});

export const SelectorPlaceholder = Html.component({
  name: "SelectorPlaceholder",
  model: Schema.Struct({ region: Select.SelectValue }),
  message: SelectorPlaceholderMessage,
}).make({
  init: () => ({ region: null }),
  update: ($, { value }) => $.evolve({ region: () => value }),
  view: (h, model) =>
    Selector(h, {
      label: "Region",
      isRequired: true,
      width: 280,
      props: {
        items: REGIONS,
        value: model.region,
        placeholder: "Pick a region",
      },
      onEmit: {
        Picked: ({ value }) =>
          SelectorPlaceholderMessage.PickedRegion({ value }),
      },
    }),
});
