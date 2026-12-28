import { Button } from "astryx-effect/Button.ts";
import { Text, TrackTruncation } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";

const Message = UiSchema.TaggedEnum({
  Measured: { cut: Schema.Boolean },
  Toggled: {},
});
export const TextMeasure = Html.component({
  name: "TextMeasure",
  model: Schema.Struct({ cut: Schema.Boolean, expanded: Schema.Boolean }),
  message: Message,
}).make({
  init: () => ({ cut: false, expanded: false }),
  update: {
    Measured: ($, { cut }) => $.evolve({ cut }),
    Toggled: ($) => $.evolve({ expanded: !$.model.expanded }),
  },
  view: (h, { cut, expanded }) =>
    VStack(h, { width: 240, gap: 2 }).children(
      Text(h, { maxLines: expanded ? 0 : 1 })
        .onMount(
          TrackTruncation().pipe(
            Mount.map((value) => Message.Measured({ cut: value })),
          ),
        )
        .children(
          "Please check the updated floor plan before booking a conference room on the third floor.",
        ),
      (cut || expanded) &&
        Button(h, {
          label: expanded ? "Collapse note" : "Read full note",
          onPress: Message.Toggled(),
        }),
    ),
});
