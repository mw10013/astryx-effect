import { svg } from "astryx-effect/glyph.ts";
import { TopNav } from "astryx-effect/TopNav.ts";
import { TopNavItem } from "astryx-effect/TopNavItem.ts";
import { TopNavMenu } from "astryx-effect/TopNavMenu.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import {
  ChartColumn as ChartSvg,
  MessageCircle as MessageSvg,
  Shield as ShieldSvg,
} from "lucide-static";

const Chart = svg(ChartSvg);
const MessageIcon = svg(MessageSvg);
const Shield = svg(ShieldSvg);

const Message = UiSchema.TaggedEnum({
  Picked: { title: Schema.String },
});

export const TopNavMenuProducts = Html.component({
  name: "TopNavMenuProducts",
  model: Schema.Struct({ picked: Schema.String }),
  message: Message,
}).make({
  init: () => ({ picked: "" }),
  update: {
    Picked: ($, { title }) => $.evolve({ picked: () => title }),
  },
  view: (h, model) =>
    TopNav(h, {
      label: "Main navigation",
      startContent: [
        TopNavItem(h, { label: "Home", href: "#home", isSelected: true }),
        // Hover, or press Enter, to open; rows with `href` are links.
        TopNavMenu(h, {
          label: "Products",
          items: [
            {
              title: "Analytics",
              description: "Track and analyze user behavior",
              icon: Chart,
              href: "#analytics",
            },
            {
              title: "Messaging",
              description: "Real-time communication tools",
              icon: MessageIcon,
              href: "#messaging",
            },
            {
              title: "Security audit",
              description:
                model.picked === "" ? "Runs an action" : `Ran ${model.picked}`,
              icon: Shield,
            },
          ],
          onEmit: { Picked: ({ title }) => Message.Picked({ title }) },
        }),
      ],
    }),
});
