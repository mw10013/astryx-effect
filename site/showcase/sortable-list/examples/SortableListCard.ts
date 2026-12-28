import { Card } from "astryx-effect/Card.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { SortableList } from "astryx-effect/SortableList.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import {
  ChartLine as ChartLineSvg,
  Inbox as InboxSvg,
  Users as UsersSvg,
} from "lucide-static";

const ICONS = {
  Inbox: svg(InboxSvg),
  Reports: svg(ChartLineSvg),
  Team: svg(UsersSvg),
};

const Section = Schema.Literals(["Inbox", "Reports", "Team"]);

const SortableListCardMessage = UiSchema.TaggedEnum({
  Reordered: { from: Schema.Number, to: Schema.Number },
  Selected: { section: Section },
});

export const SortableListCard = Html.component({
  name: "SortableListCard",
  model: Schema.Struct({
    sections: Schema.Array(Section),
    selected: Section,
  }),
  message: SortableListCardMessage,
}).make({
  init: () => ({
    sections: ["Inbox", "Reports", "Team"] as const,
    selected: "Inbox" as const,
  }),
  update: {
    Reordered: ($, { from, to }) => {
      const sections = [...$.model.sections];
      sections.splice(to, 0, ...sections.splice(from, 1));
      return $.evolve({ sections: () => sections });
    },
    Selected: ($, { section }) => $.evolve({ selected: () => section }),
  },
  view: (h, model) =>
    VStack(h, { width: 360 }).children(
      Card(h).children(
        SortableList(
          h,
          {
            header: "Sidebar",
            edge: "bleed",
            hasDividers: true,
            onEmit: ({ from, to }) =>
              SortableListCardMessage.Reordered({ from, to }),
          },
          model.sections.map((section) => ({
            id: section,
            label: section,
            startContent: Icon(h, { icon: ICONS[section], size: "sm" }),
            isSelected: section === model.selected,
            onPress: SortableListCardMessage.Selected({ section }),
          })),
        ),
      ),
    ),
});
