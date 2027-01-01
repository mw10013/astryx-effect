import { HoverCard } from "astryx-effect/HoverCard.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const HoverCardBasicMessage = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
});

export const HoverCardBasic = Html.component({
  name: "HoverCardBasic",
  model: Schema.Struct({ open: Schema.Boolean }),
  message: HoverCardBasicMessage,
}).make({
  init: () => ({ open: false }),
  update: {
    RequestedOpen: ($) => $.evolve({ open: true }),
    RequestedClose: ($) => $.evolve({ open: false }),
  },
  view: (h, model) =>
    Text(h, {}).children(
      "The first program was published by ",
      HoverCard(h, {
        content: "Ada Lovelace, 1815–1852, mathematician and writer.",
        className: "author-preview",
        style: { width: "16rem" },
        props: { open: model.open },
        onEmit: {
          RequestedOpen: () => HoverCardBasicMessage.RequestedOpen(),
          RequestedClose: () => HoverCardBasicMessage.RequestedClose(),
          Settled: () => undefined,
        },
        view: (hoverCard) =>
          hoverCard
            .trigger()
            .attr("href", "https://en.wikipedia.org/wiki/Ada_Lovelace")
            .children("Ada Lovelace"),
      }),
      " in 1843.",
    ),
});
