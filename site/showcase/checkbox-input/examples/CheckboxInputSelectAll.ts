import { CheckboxInput } from "astryx-effect/CheckboxInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const CheckboxInputSelectAllMessage = UiSchema.TaggedEnum({
  ToggledAll: { checked: Schema.Boolean },
  ToggledEmail: { checked: Schema.Boolean },
  ToggledPush: { checked: Schema.Boolean },
});

export const CheckboxInputSelectAll = Html.component({
  name: "CheckboxInputSelectAll",
  model: Schema.Struct({ email: Schema.Boolean, push: Schema.Boolean }),
  message: CheckboxInputSelectAllMessage,
}).make({
  init: () => ({ email: true, push: false }),
  update: {
    ToggledAll: ($, { checked }) =>
      $.evolve({ email: () => checked, push: () => checked }),
    ToggledEmail: ($, { checked }) => $.evolve({ email: () => checked }),
    ToggledPush: ($, { checked }) => $.evolve({ push: () => checked }),
  },
  view: (h, model) =>
    VStack(h, { gap: 2 }).children(
      CheckboxInput(h, {
        key: "all",
        label: "All notifications",
        // Mixed while one is on and the other off; a click then turns both on.
        props: {
          checked: model.email && model.push,
          indeterminate: model.email !== model.push,
        },
        onEmit: {
          Toggled: ({ checked }) =>
            CheckboxInputSelectAllMessage.ToggledAll({ checked }),
        },
      }),
      VStack(h, { gap: 2, paddingInlineStart: 6 }).children(
        CheckboxInput(h, {
          key: "email",
          label: "Email",
          size: "sm",
          props: { checked: model.email },
          onEmit: {
            Toggled: ({ checked }) =>
              CheckboxInputSelectAllMessage.ToggledEmail({ checked }),
          },
        }),
        CheckboxInput(h, {
          key: "push",
          label: "Push",
          size: "sm",
          props: { checked: model.push },
          onEmit: {
            Toggled: ({ checked }) =>
              CheckboxInputSelectAllMessage.ToggledPush({ checked }),
          },
        }),
      ),
    ),
});
