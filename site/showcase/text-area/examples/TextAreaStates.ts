import { TextArea } from "astryx-effect/TextArea.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const TextAreaStates = Html.component({
  name: "TextAreaStates",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    VStack(h, { gap: 4, width: 360 }).children(
      TextArea(h, {
        key: "notes",
        label: "Release notes",
        isReadOnly: true,
        rows: 3,
        props: { value: "Fixed the export dialog.\nFaster thumbnails." },
      }),
      TextArea(h, {
        key: "comment",
        label: "Comment",
        description: "Comments are closed",
        rows: 3,
        props: { value: "", disabled: true },
      }),
    ),
});
