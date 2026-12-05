import { TextArea } from "astryx-effect/TextArea.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const MAX_LENGTH = 200;

const TextAreaPromptMessage = UiSchema.TaggedEnum({
  ChangedPrompt: { value: Schema.String },
});

export const TextAreaPrompt = Html.component({
  name: "TextAreaPrompt",
  model: Schema.Struct({ prompt: Schema.String }),
  message: TextAreaPromptMessage,
}).make({
  init: () => ({
    prompt: "A tall, thin portrait.\nSoft window light from the left.",
  }),
  update: ($, { value }) => $.evolve({ prompt: () => value }),
  view: (h, model) =>
    TextArea(h, {
      label: "Prompt",
      description: `${String(model.prompt.length)} of ${String(MAX_LENGTH)} characters`,
      rows: 4,
      htmlMaxLength: MAX_LENGTH,
      width: 360,
      props: { value: model.prompt },
      onUpdate: ({ value }) => TextAreaPromptMessage.ChangedPrompt({ value }),
    }),
});
