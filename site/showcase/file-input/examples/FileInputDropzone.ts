import { FileInput } from "astryx-effect/FileInput.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Message = UiSchema.TaggedEnum({
  Picked: { names: Schema.Array(Schema.String) },
  Rejected: {},
  Cleared: {},
});

export const FileInputDropzone = Html.component({
  name: "FileInputDropzone",
  model: Schema.Struct({
    names: Schema.Array(Schema.String),
    invalid: Schema.Boolean,
  }),
  message: Message,
}).make({
  init: () => ({ names: [], invalid: false }),
  update: {
    Picked: ($, { names }) => ({ names, invalid: false }),
    Rejected: ($) => $.evolve({ invalid: true }),
    Cleared: () => ({ names: [], invalid: false }),
  },
  view: (h, model) =>
    FileInput(h, {
      label: "Photos",
      mode: "dropzone",
      width: 360,
      maxFiles: 3,
      description: "Choose up to three images.",
      props: { accept: ["image/*"], multiple: true, invalid: model.invalid },
      error: "Choose no more than three files, all images.",
      fileNames: model.names,
      onEmit: {
        Picked: ({ files }) =>
          Message.Picked({ names: files.map((file) => file.name) }),
        Rejected: () => Message.Rejected(),
      },
      onClear: Message.Cleared(),
    }),
});
