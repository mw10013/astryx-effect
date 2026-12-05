import { Card } from "astryx-effect/Card.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { List } from "astryx-effect/List.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import {
  Bell as BellSvg,
  ChevronRight as ChevronRightSvg,
  CreditCard as CreditCardSvg,
  Lock as LockSvg,
  User as UserSvg,
} from "lucide-static";

const Bell = svg(BellSvg);
const ChevronRight = svg(ChevronRightSvg);
const CreditCard = svg(CreditCardSvg);
const Lock = svg(LockSvg);
const User = svg(UserSvg);

const SECTIONS = [
  { label: "Profile", description: "Name, photo and bio", icon: User },
  { label: "Notifications", description: "Email and push", icon: Bell },
  { label: "Security", description: "Password and two-step", icon: Lock },
  { label: "Billing", description: "Plan and invoices", icon: CreditCard },
];

const ListNavMessage = UiSchema.TaggedEnum({
  SelectedSection: { label: Schema.String },
});

export const ListNav = Html.component({
  name: "ListNav",
  model: Schema.Struct({ section: Schema.String }),
  message: ListNavMessage,
}).make({
  init: () => ({ section: "Profile" }),
  update: ($, { label }) => $.evolve({ section: () => label }),
  view: (h, model) =>
    VStack(h, { gap: 3, width: 360 }).children(
      Card(h, {}).children(
        List(
          h,
          { density: "spacious" },
          SECTIONS.map((section) => ({
            label: section.label,
            description: section.description,
            startContent: Icon(h, { icon: section.icon }),
            endContent: Icon(h, {
              icon: ChevronRight,
              color: "secondary",
            }),
            isSelected: section.label === model.section,
            onPress: ListNavMessage.SelectedSection({ label: section.label }),
          })),
        ),
      ),
      Text(h, { color: "secondary" }).children(`Showing ${model.section}`),
    ),
});
