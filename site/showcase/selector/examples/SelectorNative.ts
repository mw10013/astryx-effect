import { Selector } from "astryx-effect/Selector.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Message = UiSchema.TaggedEnum({ Picked: { value: Schema.String } });

export const SelectorNative = Html.component({
  name: "SelectorNative",
  model: Schema.String,
  message: Message,
}).make({
  init: () => "email",
  update: (_$, { value }) => value,
  view: (h, value) =>
    h.form.children(
      Selector(h, {
        label: "Delivery method",
        nativePicker: "touch",
        props: {
          name: "delivery",
          value,
          items: [
            { value: "email", label: "Email" },
            { value: "post", label: "Postal mail" },
          ],
        },
        onEmit: (event) =>
          event._tag === "Picked" && typeof event.value === "string"
            ? Message.Picked({ value: event.value })
            : undefined,
      }),
    ),
});
