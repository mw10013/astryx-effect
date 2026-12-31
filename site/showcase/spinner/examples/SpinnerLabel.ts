import { Button } from "astryx-effect/Button.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Spinner } from "astryx-effect/Spinner.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Message = UiSchema.TaggedEnum({ Toggle: {} });

export const SpinnerLabel = Html.component({
  name: "SpinnerLabel",
  model: Schema.Struct({ loading: Schema.Boolean }),
  message: Message,
}).make({
  init: () => ({ loading: false }),
  update: ($) => $.evolve({ loading: (loading) => !loading }),
  view: (h, { loading }) =>
    HStack(h, { gap: 3, vAlign: "center" }).children(
      Button(h, {
        label: loading ? "Cancel" : "Load photos",
        onPress: Message.Toggle(),
      }),
      loading && Spinner(h, { size: "xl", label: "Loading photos" }),
    ),
});
