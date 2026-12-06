import { FileInput } from "astryx-effect/FileInput.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Message = UiSchema.TaggedEnum({
  Picked: { names: Schema.Array(Schema.String) },
  Cleared: {},
});

export const FileInputDropzone = Html.component({
  name: "FileInputDropzone",
  model: Schema.Struct({ names: Schema.Array(Schema.String) }),
  message: Message,
}).make({
  init: () => ({ names: [] }),
  update: {
    Picked: ($, { names }) =>
      $.evolve({ names: (before) => [...before, ...names] }),
    Cleared: () => ({ names: [] }),
  },
  view: (h, model) =>
    // Drop images on the zone, or click it to pick them.
    FileInput(h, {
      label: "Photos",
      mode: "dropzone",
      width: 360,
      props: { accept: ["image/*"], multiple: true },
      fileNames: model.names,
      // `Rejected` names files `accept` turns away; this example ignores it.
      onEmit: (event) =>
        event._tag === "Picked"
          ? Message.Picked({ names: event.files.map((file) => file.name) })
          : undefined,
      onClear: Message.Cleared(),
    }),
});
