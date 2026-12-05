import { Link } from "astryx-effect/Link.ts";
import { Text } from "astryx-effect/Text.ts";
import { VisuallyHidden } from "astryx-effect/VisuallyHidden.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const VisuallyHiddenLink = Html.component({
  name: "VisuallyHiddenLink",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    Text(h, { as: "p" }).children(
      "Plans start at $8 a seat. ",
      Link(h, { href: "#pricing" }, [
        "Read more",
        VisuallyHidden(h).children(" about pricing"),
      ]),
    ),
});
