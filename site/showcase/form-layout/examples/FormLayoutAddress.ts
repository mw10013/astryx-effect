import { FormLayout } from "astryx-effect/FormLayout.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Line = Schema.Literals(["street", "city", "state", "zip"]);

const FormLayoutAddressMessage = UiSchema.TaggedEnum({
  ChangedLine: { line: Line, value: Schema.String },
});

export const FormLayoutAddress = Html.component({
  name: "FormLayoutAddress",
  model: Schema.Struct({
    street: Schema.String,
    city: Schema.String,
    state: Schema.String,
    zip: Schema.String,
  }),
  message: FormLayoutAddressMessage,
}).make({
  init: () => ({
    street: "12 Mill Lane",
    city: "Portland",
    state: "OR",
    zip: "97205",
  }),
  update: ($, { line, value }) => ({ ...$.model, [line]: value }),
  view: (h, model) => {
    const field = (line: typeof Line.Type, label: string) =>
      TextInput(h, {
        key: line,
        label,
        props: { value: model[line] },
        onUpdate: ({ value }) =>
          FormLayoutAddressMessage.ChangedLine({ line, value }),
      });
    return FormLayout(h).children(
      field("street", "Street"),
      FormLayout(h, { direction: "horizontal" }).children(
        field("city", "City"),
        field("state", "State"),
        field("zip", "ZIP"),
      ),
    );
  },
});
