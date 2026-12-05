import { TextInput } from "astryx-effect/TextInput.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const TextInputStatusMessage = UiSchema.TaggedEnum({
  ChangedUsername: { value: Schema.String },
  ChangedEmail: { value: Schema.String },
});

export const TextInputStatus = Html.component({
  name: "TextInputStatus",
  model: Schema.Struct({ username: Schema.String, email: Schema.String }),
  message: TextInputStatusMessage,
}).make({
  init: () => ({ username: "ada", email: "ada@example" }),
  update: {
    ChangedUsername: ($, { value }) => $.evolve({ username: () => value }),
    ChangedEmail: ($, { value }) => $.evolve({ email: () => value }),
  },
  view: (h, model) =>
    VStack(h, { gap: 4, width: 320 }).children(
      TextInput(h, {
        key: "username",
        label: "Username",
        status:
          model.username.length >= 3
            ? { type: "success", message: "Available" }
            : undefined,
        props: {
          value: model.username,
          invalid: model.username.length < 3,
        },
        error: "At least 3 characters",
        onUpdate: ({ value }) =>
          TextInputStatusMessage.ChangedUsername({ value }),
      }),
      TextInput(h, {
        key: "email",
        label: "Email",
        type: "email",
        statusVariant: "detached",
        status: model.email.includes(".")
          ? undefined
          : { type: "warning", message: "This address has no domain ending" },
        props: { value: model.email },
        onUpdate: ({ value }) => TextInputStatusMessage.ChangedEmail({ value }),
      }),
    ),
});
