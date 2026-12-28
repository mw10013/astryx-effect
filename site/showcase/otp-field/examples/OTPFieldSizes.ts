import { OTPField } from "astryx-effect/OTPField.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Redacted from "effect/Redacted";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Size = Schema.Literals(["sm", "md", "lg"]);
const Code = Schema.Redacted(Schema.String);

const OTPFieldSizesMessage = UiSchema.TaggedEnum({
  UpdatedCode: { size: Size, value: Code },
});

export const OTPFieldSizes = Html.component({
  name: "OTPFieldSizes",
  model: Schema.Struct({ sm: Code, md: Code, lg: Code }),
  message: OTPFieldSizesMessage,
}).make({
  init: () => ({
    sm: Redacted.make("12"),
    md: Redacted.make("1234"),
    lg: Redacted.make("a1b2"),
  }),
  update: ($, { size, value }) => ({ ...$.model, [size]: value }),
  view: (h, model) =>
    VStack(h, { gap: 4 }).children(
      Size.literals.map((size) =>
        OTPField(h, {
          key: size,
          label: `Size ${size}`,
          size,
          props: {
            value: model[size],
            length: 4,
            mask: size === "lg",
            validationType: size === "lg" ? "alphanumeric" : "numeric",
          },
          onEmit: {
            Updated: ({ value }) =>
              OTPFieldSizesMessage.UpdatedCode({ size, value }),
            Completed: () => undefined,
            Rejected: () => undefined,
          },
        }),
      ),
    ),
});
