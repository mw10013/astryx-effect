import { FileInput } from "astryx-effect/FileInput.ts";
import * as ByteSize from "effect/ByteSize";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Message = UiSchema.TaggedEnum({
  Picked: { name: Schema.String },
  Rejected: { error: Schema.String },
  Cleared: {},
});

export const FileInputResume = Html.component({
  name: "FileInputResume",
  model: Schema.Struct({
    name: Schema.NullOr(Schema.String),
    error: Schema.NullOr(Schema.String),
  }),
  message: Message,
}).make({
  init: () => ({ name: null, error: null }),
  update: {
    Picked: (_, { name }) => ({ name, error: null }),
    Rejected: ($, { error }) => $.evolve({ error: () => error }),
    Cleared: () => ({ name: null, error: null }),
  },
  view: (h, model) =>
    // The model keeps the file's name; a Command would take the `File`.
    FileInput(h, {
      label: "Resume",
      description: "A PDF, at most 5 MB",
      width: 320,
      props: {
        accept: [".pdf"],
        maxSize: ByteSize.mebibytes(5),
        invalid: model.error !== null,
      },
      error: model.error ?? undefined,
      fileNames: model.name === null ? [] : [model.name],
      onEmit: {
        Picked: ({ files }) => Message.Picked({ name: files[0]?.name ?? "" }),
        Rejected: ({ files, reason }) =>
          Message.Rejected({
            error: files
              .map((file) =>
                reason === "file-too-large"
                  ? `"${file.name}" exceeds 5.0 MB limit`
                  : `"${file.name}" is not an accepted file type`,
              )
              .join(", "),
          }),
      },
      onClear: Message.Cleared(),
    }),
});
