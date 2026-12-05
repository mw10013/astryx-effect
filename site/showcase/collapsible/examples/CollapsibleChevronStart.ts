import { Collapsible } from "astryx-effect/Collapsible.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const FOLDERS = [
  { key: "stash", label: "Stash", files: "clogs-001, alicia-orig-002" },
  { key: "review", label: "Review", files: "draft-003, draft-004" },
  { key: "archive", label: "Archive", files: "2025-summer, 2025-winter" },
] as const;

const Folder = Schema.Literals(["stash", "review", "archive"]);

const CollapsibleChevronStartMessage = UiSchema.TaggedEnum({
  ToggledFolder: { folder: Folder, open: Schema.Boolean },
});

export const CollapsibleChevronStart = Html.component({
  name: "CollapsibleChevronStart",
  model: Schema.Struct({ open: Schema.Array(Folder) }),
  message: CollapsibleChevronStartMessage,
}).make({
  init: () => ({ open: ["stash"] as const }),
  update: ($, { folder, open }) =>
    $.evolve({
      open: (folders) =>
        open ? [...folders, folder] : folders.filter((each) => each !== folder),
    }),
  view: (h, model) =>
    VStack(h, { width: 360 }).children(
      FOLDERS.map(({ key, label, files }) =>
        Collapsible(h, {
          key,
          props: { open: model.open.includes(key) },
          onEmit: {
            Toggled: ({ open }) =>
              CollapsibleChevronStartMessage.ToggledFolder({
                folder: key,
                open,
              }),
            Settled: () => undefined,
          },
          chevronPosition: "start",
          trigger: label,
          children: Text(h, {
            type: "supporting",
            color: "secondary",
          }).children(files),
        }),
      ),
    ),
});
