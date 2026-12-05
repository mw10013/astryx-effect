import { CheckboxList } from "astryx-effect/CheckboxList.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const CheckboxListSelectAllMessage = UiSchema.TaggedEnum({
  UpdatedChannels: { value: Schema.Array(Schema.String) },
});

export const CheckboxListSelectAll = Html.component({
  name: "CheckboxListSelectAll",
  model: Schema.Struct({ channels: Schema.Array(Schema.String) }),
  message: CheckboxListSelectAllMessage,
}).make({
  init: () => ({ channels: ["email"] }),
  update: ($, { value }) => $.evolve({ channels: () => value }),
  view: (h, model) =>
    CheckboxList(
      h,
      {
        label: "Channels",
        hasDividers: true,
        width: 320,
        props: { value: model.channels },
        onEmit: {
          Updated: ({ value }) =>
            CheckboxListSelectAllMessage.UpdatedChannels({ value }),
        },
      },
      [
        // The kit's parent checkbox: mixed while some channels are on.
        { value: "all", label: "All channels", parent: true },
        { value: "email", label: "Email" },
        { value: "push", label: "Push" },
        { value: "sms", label: "SMS", disabled: true },
      ],
    ),
});
