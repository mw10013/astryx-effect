import { TabList } from "astryx-effect/TabList.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const TabListNavigation = Html.component({
  name: "TabListNavigation",
  model: Schema.Void,
  message: Schema.Never,
}).make({
  init: () => undefined,
  update: ($) => $.model,
  view: (h) =>
    VStack(h, { width: 232 }).children(
      TabList(
        h,
        {
          "aria-label": "Templates",
          role: "navigation",
          hasDivider: true,
          props: { value: "file-explorer" },
        },
        [
          {
            value: "file-explorer",
            label: "File Explorer",
            href: "/templates/file-explorer",
          },
          {
            value: "kanban-board",
            label: "Kanban Board",
            href: "/templates/kanban-board",
          },
          {
            value: "incident-console",
            label: "Incident Console",
            href: "/templates/incident-console",
          },
          {
            value: "canvas-editor",
            label: "Canvas Editor",
            href: "/templates/canvas-editor",
          },
        ],
      ),
    ),
});
