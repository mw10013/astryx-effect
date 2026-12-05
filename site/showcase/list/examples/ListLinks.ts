import { Badge } from "astryx-effect/Badge.ts";
import { Card } from "astryx-effect/Card.ts";
import { List } from "astryx-effect/List.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const ListLinks = Html.component({
  name: "ListLinks",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    Card(h, { width: 360 }).children(
      List(h, { hasDividers: true, edge: "bleed" }, [
        {
          label: "Astryx",
          description: "The design system this site ports",
          href: "https://github.com/meta/astryx",
          target: "_blank",
        },
        {
          label: "Effect",
          description: "The runtime the components draw with",
          href: "https://effect.website",
          target: "_blank",
          endContent: Badge(h, { label: "New", variant: "info" }),
        },
        {
          label: "Archived docs",
          description: "Disabled: keeps its tab stop, cannot open",
          href: "https://example.com",
          isDisabled: true,
        },
      ]),
    ),
});
