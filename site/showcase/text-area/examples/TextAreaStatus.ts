import { TextArea } from "astryx-effect/TextArea.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const MIN_LENGTH = 20;

const TextAreaStatusMessage = UiSchema.TaggedEnum({
  ChangedFeedback: { value: Schema.String },
});

export const TextAreaStatus = Html.component({
  name: "TextAreaStatus",
  model: Schema.Struct({ feedback: Schema.String }),
  message: TextAreaStatusMessage,
}).make({
  init: () => ({ feedback: "Too short" }),
  update: ($, { value }) => $.evolve({ feedback: () => value }),
  view: (h, model) => {
    const isLongEnough = model.feedback.trim().length >= MIN_LENGTH;
    return TextArea(h, {
      label: "Feedback",
      isRequired: true,
      width: 360,
      status: isLongEnough
        ? { type: "success", message: "Ready to send" }
        : undefined,
      props: { value: model.feedback, invalid: !isLongEnough },
      error: `Write at least ${String(MIN_LENGTH)} characters`,
      onUpdate: ({ value }) => TextAreaStatusMessage.ChangedFeedback({ value }),
    });
  },
});
