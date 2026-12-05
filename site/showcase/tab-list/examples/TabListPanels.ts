import { makeTabList } from "astryx-effect/TabList.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Pane = Schema.Literals(["overview", "activity", "settings"]);

const PaneTabList = makeTabList({ value: Pane });

const PANES = {
  overview: "Three folders, 128 images and 12 notes.",
  activity: "alicia-orig-002 moved to Review an hour ago.",
  settings: "Sync runs every fifteen minutes.",
} as const;

const TabListPanelsMessage = UiSchema.TaggedEnum({
  SelectedPane: { value: Pane },
});

export const TabListPanels = Html.component({
  name: "TabListPanels",
  model: Schema.Struct({ pane: Pane }),
  message: TabListPanelsMessage,
}).make({
  init: () => ({ pane: "overview" as const }),
  update: ($, { value }) => $.evolve({ pane: () => value }),
  view: (h, model) =>
    VStack(h, { gap: 4, width: 420 }).children(
      PaneTabList(
        h,
        {
          "aria-label": "Project",
          hasDivider: true,
          props: { value: model.pane },
          onEmit: {
            Selected: ({ value }) =>
              TabListPanelsMessage.SelectedPane({ value }),
          },
        },
        [
          { value: "overview", label: "Overview" },
          { value: "activity", label: "Activity" },
          { value: "settings", label: "Settings" },
        ],
      ),
      Text(h, { color: "secondary" }).children(PANES[model.pane]),
    ),
});
