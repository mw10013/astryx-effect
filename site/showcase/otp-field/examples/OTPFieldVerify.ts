import { OTPField } from "astryx-effect/OTPField.ts";
import * as Redacted from "effect/Redacted";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const RIGHT_CODE = "123456";

const Code = Schema.Redacted(Schema.String);
const Result = Schema.Literals(["unknown", "right", "wrong"]);

const OTPFieldVerifyMessage = UiSchema.TaggedEnum({
  UpdatedCode: { value: Code },
  CompletedCode: { value: Code },
});

export const OTPFieldVerify = Html.component({
  name: "OTPFieldVerify",
  model: Schema.Struct({ code: Code, result: Result }),
  message: OTPFieldVerifyMessage,
}).make({
  init: () => ({ code: Redacted.make(""), result: "unknown" }),
  update: {
    UpdatedCode: ($, { value }) => ({ code: value, result: "unknown" }),
    CompletedCode: ($, { value }) => ({
      ...$.model,
      result: Redacted.value(value) === RIGHT_CODE ? "right" : "wrong",
    }),
  },
  view: (h, model) =>
    OTPField(h, {
      label: "Verification code",
      width: "min(360px, 100%)",
      description: "We sent six digits to your phone.",
      status:
        model.result === "right"
          ? { type: "success", message: "Verified" }
          : undefined,
      props: {
        value: model.code,
        length: 6,
        invalid: model.result === "wrong",
      },
      error: "That code isn't right. Check the message and try again.",
      onEmit: {
        Updated: ({ value }) => OTPFieldVerifyMessage.UpdatedCode({ value }),
        Completed: ({ value }) =>
          OTPFieldVerifyMessage.CompletedCode({ value }),
        Rejected: () => undefined,
      },
    }),
});
