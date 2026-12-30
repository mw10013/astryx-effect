import {
  CodeBlock,
  type CodeBlockCopyStatus,
  CopyCode,
} from "astryx-effect/CodeBlock.ts";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const CODE = `import { Effect } from "effect";

const program = Effect.log("Hello");`;

const CopyStatus = Schema.Literals(["idle", "copied", "failed"]);

const CodeBlockCopyMessage = UiSchema.TaggedEnum({
  PressedCopy: {},
  ChangedCopyStatus: { status: CopyStatus },
});

export const CodeBlockCopy = Html.component({
  name: "CodeBlockCopy",
  model: Schema.Struct({
    copyStatus: CopyStatus,
    copyAnnouncementKey: Schema.Number,
  }),
  message: CodeBlockCopyMessage,
  restore: false,
}).make({
  init: () => ({
    copyStatus: "idle" as CodeBlockCopyStatus,
    copyAnnouncementKey: 0,
  }),
  update: ($, message) =>
    message._tag === "PressedCopy"
      ? $.run(
          CopyCode.make({ code: CODE }).pipe(
            Command.map((status) =>
              CodeBlockCopyMessage.ChangedCopyStatus({ status }),
            ),
          ),
        )
      : $.evolve({
          copyStatus: message.status,
          copyAnnouncementKey: $.model.copyAnnouncementKey + 1,
        }),
  view: (h, model) =>
    CodeBlock(h, {
      code: CODE,
      language: "typescript",
      title: "program.ts",
      onCopyPress: CodeBlockCopyMessage.PressedCopy(),
      copyStatus: model.copyStatus,
      copyAnnouncementKey: model.copyAnnouncementKey,
    }),
});
