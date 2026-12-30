import { FileInput } from "astryx-effect/FileInput.ts";
import * as ByteSize from "effect/ByteSize";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Message = UiSchema.TaggedEnum({
  Picked: { files: Schema.Array(Schema.File) },
  Rejected: { error: Schema.String },
  Cleared: {},
});

export const FileInputResume = Html.component({
  name: "FileInputResume",
  model: Schema.Struct({
    files: Schema.Array(Schema.File),
    error: Schema.NullOr(Schema.String),
  }),
  message: Message,
  restore: false,
}).make({
  init: () => ({ files: [], error: null }),
  update: {
    Picked: (_, { files }) => ({ files, error: null }),
    Rejected: ($, { error }) => $.evolve({ error: () => error }),
    Cleared: () => ({ files: [], error: null }),
  },
  view: (h, model) =>
    h.form.attrs({ method: "post", enctype: "multipart/form-data" }).children(
      FileInput(h, {
        label: "Resume",
        description: "A PDF, at most 5 MB",
        width: 320,
        props: {
          name: "resume",
          accept: [".pdf"],
          maxSize: ByteSize.mebibytes(5),
          invalid: model.error !== null,
        },
        error: model.error ?? undefined,
        files: model.files,
        onEmit: {
          Picked: ({ files }) => Message.Picked({ files }),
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
    ),
});
