import type { BreadcrumbItemProps } from "astryx-effect/BreadcrumbItem.ts";
import { Breadcrumbs } from "astryx-effect/Breadcrumbs.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const FOLDERS: readonly string[] = ["stash", "notes", "drafts", "2026"];

const BreadcrumbsFoldersMessage = UiSchema.TaggedEnum({
  OpenedFolder: { depth: Schema.Number },
  RequestedMenu: { open: Schema.Boolean },
});
type BreadcrumbsFoldersMessage = typeof BreadcrumbsFoldersMessage.Type;

export const BreadcrumbsFolders = Html.component({
  name: "BreadcrumbsFolders",
  model: Schema.Struct({ depth: Schema.Number, open: Schema.Boolean }),
  message: BreadcrumbsFoldersMessage,
}).make({
  init: () => ({ depth: FOLDERS.length - 1, open: false }),
  update: {
    OpenedFolder: ($, { depth }) =>
      $.evolve({ depth: () => depth, open: () => false }),
    RequestedMenu: ($, { open }) => $.evolve({ open: () => open }),
  },
  view: (h, model) => {
    const path = FOLDERS.slice(0, model.depth + 1);
    // The folders above the last two fold into one menu.
    const above = path.slice(0, -2);
    const shown = path.slice(-2);
    const folders: BreadcrumbItemProps<BreadcrumbsFoldersMessage>[] = shown.map(
      (name, index) => ({
        children: name,
        onPress:
          index === shown.length - 1
            ? undefined
            : BreadcrumbsFoldersMessage.OpenedFolder({
                depth: above.length + index,
              }),
      }),
    );
    const menu: BreadcrumbItemProps<BreadcrumbsFoldersMessage> = {
      children: "…",
      element: h.button.attr("aria-label", "Folders above"),
      menu: {
        items: [
          {
            type: "group",
            title: "Folders above",
            items: above.map((name) => ({ value: name })),
          },
        ],
        props: {
          open: model.open,
          items: above.map((name) => ({ value: name, label: name })),
        },
        onEmit: (event) => {
          if (event._tag === "Picked")
            return BreadcrumbsFoldersMessage.OpenedFolder({
              depth: path.indexOf(event.value),
            });
          return event._tag === "RequestedOpen" ||
            event._tag === "RequestedClose"
            ? BreadcrumbsFoldersMessage.RequestedMenu({
                open: event._tag === "RequestedOpen",
              })
            : undefined;
        },
      },
    };
    return VStack(h, { gap: 2 }).children(
      Breadcrumbs(
        h,
        { label: "Folder path" },
        above.length === 0 ? folders : [menu, ...folders],
      ),
      Text(h, { type: "supporting" }).children(`In ${path.join("/")}.`),
    );
  },
});
