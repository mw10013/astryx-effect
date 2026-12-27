import { Link } from "astryx-effect/Link.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const COMMENTS = 24;

const LinkActionsMessage = UiSchema.TaggedEnum({
  ClickedShowMore: {},
});

export const LinkActions = Html.component({
  name: "LinkActions",
  model: Schema.Struct({ shown: Schema.Number }),
  message: LinkActionsMessage,
}).make({
  init: () => ({ shown: 2 }),
  update: ($) => $.evolve({ shown: (shown) => Math.min(shown + 2, COMMENTS) }),
  view: (h, model) =>
    VStack(h, { gap: 2 }).children(
      Text(h).children(
        `Showing ${String(model.shown)} of ${String(COMMENTS)} comments.`,
      ),
      Link(h, { href: "#comments" }, "Show more").on(
        "click",
        LinkActionsMessage.ClickedShowMore(),
        { preventDefault: true },
      ),
    ),
});
