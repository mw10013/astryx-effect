import { Badge } from "astryx-effect/Badge.ts";
import { Card } from "astryx-effect/Card.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Link } from "astryx-effect/Link.ts";
import { MetadataList } from "astryx-effect/MetadataList.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import {
  Calendar as CalendarSvg,
  Mail as MailSvg,
  Shield as ShieldSvg,
  User as UserSvg,
} from "lucide-static";

const Calendar = svg(CalendarSvg);
const Mail = svg(MailSvg);
const Shield = svg(ShieldSvg);
const User = svg(UserSvg);

export const MetadataListProfile = Html.component({
  name: "MetadataListProfile",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    Card(h, { width: 400 }).children(
      MetadataList(
        h,
        { title: Text(h, { type: "label" }).children("Account") },
        [
          {
            label: "Name",
            icon: Icon(h, { icon: User, size: "sm" }),
            children: "Ada Lovelace",
          },
          {
            label: "Email",
            icon: Icon(h, { icon: Mail, size: "sm" }),
            children: Link(
              h,
              { href: "mailto:ada@example.com" },
              "ada@example.com",
            ),
          },
          {
            label: "Role",
            icon: Icon(h, { icon: Shield, size: "sm" }),
            children: Badge(h, { label: "Admin", variant: "info" }),
          },
          {
            label: "Joined",
            icon: Icon(h, { icon: Calendar, size: "sm" }),
            children: "March 4, 2026",
          },
        ],
      ),
    ),
});
