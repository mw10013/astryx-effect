import { TopNav } from "astryx-effect/TopNav.ts";
import { TopNavMegaMenu } from "astryx-effect/TopNavMegaMenu.ts";
import { TopNavMegaMenuItem } from "astryx-effect/TopNavMegaMenuItem.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Message = UiSchema.TaggedEnum({
  Changed: { open: Schema.Boolean },
  Saved: {},
});
export const TopNavMegaMenuActions = Html.component({
  name: "TopNavMegaMenuActionsExample",
  model: Schema.Struct({ open: Schema.Boolean, saved: Schema.Boolean }),
  message: Message,
}).make({
  init: () => ({ open: false, saved: false }),
  update: {
    Changed: ($, { open }) => $.evolve({ open }),
    Saved: ($) => $.evolve({ saved: true }),
  },
  view: (h, { open, saved }) =>
    VStack(h, { gap: 2 }).children(
      TopNav(h, {
        heading: "Workspace",
        startContent: TopNavMegaMenu(h, {
          label: "Files",
          onOpenChange: (open) => Message.Changed({ open }),
          items: (panel) =>
            TopNavMegaMenuItem(h, {
              panel,
              title: "Save workspace",
              onPress: Message.Saved(),
            }),
        }),
      }),
      h.output.children(
        open
          ? "File actions open"
          : saved
            ? "Workspace saved"
            : "File actions closed",
      ),
    ),
});
