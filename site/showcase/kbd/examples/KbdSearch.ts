import { Card } from "astryx-effect/Card.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Kbd } from "astryx-effect/Kbd.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import * as UiSchema from "effect/ui/UiSchema";

const KbdSearchMessage = UiSchema.TaggedEnum({
  PressedSearch: {},
  PressedEscape: {},
});

export const KbdSearch = Html.component({
  name: "KbdSearch",
  model: Schema.Struct({ isOpen: Schema.Boolean }),
  message: KbdSearchMessage,
}).make({
  init: () => ({ isOpen: false }),
  update: {
    PressedSearch: ($) => $.evolve({ isOpen: (isOpen) => !isOpen }),
    PressedEscape: ($) => $.evolve({ isOpen: () => false }),
  },
  subscriptions: () => [
    HtmlSubscription.onDocument("keydown", ({ key, meta, ctrl }) =>
      key.toLowerCase() === "k" && (meta || ctrl)
        ? KbdSearchMessage.PressedSearch()
        : key === "Escape"
          ? KbdSearchMessage.PressedEscape()
          : undefined,
    ),
  ],
  view: (h, model) =>
    Card(h, { width: 320 }).children(
      HStack(h, { gap: 2, vAlign: "center", hAlign: "between" }).children(
        Text(h, { color: model.isOpen ? "primary" : "secondary" }).children(
          model.isOpen ? "Search is open" : "Press to search",
        ),
        Kbd(h, { keys: model.isOpen ? "esc" : "mod+k" }),
      ),
    ),
});
