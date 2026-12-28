import { svg } from "astryx-effect/glyph.ts";
import { Selector } from "astryx-effect/Selector.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Select from "effect/ui/kit/Select";
import * as UiSchema from "effect/ui/UiSchema";
import {
  Building2 as BuildingSvg,
  Globe as GlobeSvg,
  Lock as LockSvg,
  Users as UsersSvg,
} from "lucide-static";

const AUDIENCES = [
  {
    type: "section",
    title: "Inside Acme",
    options: [
      {
        value: "private",
        label: "Private",
        description: "Only you",
        icon: svg(LockSvg),
      },
      {
        value: "team",
        label: "Team",
        description: "The 8 people in Design",
        icon: svg(UsersSvg),
      },
      {
        value: "company",
        label: "Company",
        description: "Anyone with an Acme account",
        icon: svg(BuildingSvg),
      },
    ],
  },
  { type: "divider" },
  {
    type: "section",
    title: "Outside Acme",
    options: [
      {
        value: "public",
        label: "Public",
        description: "An admin has turned this off",
        icon: svg(GlobeSvg),
        disabled: true,
      },
    ],
  },
] as const;

const SelectorSectionsMessage = UiSchema.TaggedEnum({
  PickedAudience: { value: Select.SelectValue },
});

export const SelectorSections = Html.component({
  name: "SelectorSections",
  model: Schema.Struct({ audience: Select.SelectValue }),
  message: SelectorSectionsMessage,
}).make({
  init: () => ({ audience: "team" }),
  update: ($, { value }) => $.evolve({ audience: () => value }),
  view: (h, model) =>
    Selector(h, {
      label: "Who can view",
      indicatorPosition: "start",
      width: 280,
      props: { items: AUDIENCES, value: model.audience },
      onEmit: {
        Picked: ({ value }) =>
          SelectorSectionsMessage.PickedAudience({ value }),
      },
    }),
});
