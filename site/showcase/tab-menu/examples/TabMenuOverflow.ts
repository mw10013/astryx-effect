import { svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { makeTabList } from "astryx-effect/TabList.ts";
import { TabMenu } from "astryx-effect/TabMenu.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import { Archive as ArchiveSvg, Settings as SettingsSvg } from "lucide-static";

const Archive = svg(ArchiveSvg);
const Settings = svg(SettingsSvg);

const Pane = Schema.Literals(["overview", "activity", "settings", "archive"]);

const PaneTabList = makeTabList({ value: Pane });

const PANES = {
  overview: "Three folders, 128 images and 12 notes.",
  activity: "alicia-orig-002 moved to Review an hour ago.",
  settings: "Sync runs every fifteen minutes.",
  archive: "Two folders were archived last week.",
} as const;

const TabMenuOverflowMessage = UiSchema.TaggedEnum({
  SelectedPane: { value: Pane },
});

export const TabMenuOverflow = Html.component({
  name: "TabMenuOverflow",
  model: Schema.Struct({ pane: Pane }),
  message: TabMenuOverflowMessage,
}).make({
  init: () => ({ pane: "overview" as const }),
  update: ($, { value }) => $.evolve({ pane: () => value }),
  view: (h, model) =>
    VStack(h, { gap: 4, width: 420 }).children(
      HStack(h, { gap: 0.5 }).children(
        PaneTabList(
          h,
          {
            "aria-label": "Project",
            props: { value: model.pane },
            onEmit: {
              Selected: ({ value }) =>
                TabMenuOverflowMessage.SelectedPane({ value }),
            },
          },
          [
            { value: "overview", label: "Overview" },
            { value: "activity", label: "Activity" },
          ],
        ),
        TabMenu(h, {
          label: "More",
          value: model.pane,
          options: [
            { value: "settings", label: "Settings", icon: Settings },
            { value: "archive", label: "Archive", icon: Archive },
          ],
          onEmit: {
            Selected: ({ value }) =>
              TabMenuOverflowMessage.SelectedPane({ value }),
          },
        }),
      ),
      Text(h, { color: "secondary" }).children(PANES[model.pane]),
    ),
});
