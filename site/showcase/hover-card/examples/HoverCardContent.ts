import { Heading } from "astryx-effect/Heading.ts";
import { HoverCard } from "astryx-effect/HoverCard.ts";
import { MetadataList } from "astryx-effect/MetadataList.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const HoverCardContentMessage = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
});

export const HoverCardContent = Html.component({
  name: "HoverCardContent",
  model: Schema.Struct({ open: Schema.Boolean }),
  message: HoverCardContentMessage,
}).make({
  init: () => ({ open: false }),
  update: {
    RequestedOpen: ($) => $.evolve({ open: true }),
    RequestedClose: ($) => $.evolve({ open: false }),
  },
  view: (h, model) =>
    Text(h, {}).children(
      "Deployed from ",
      HoverCard(h, {
        content: VStack(h, { gap: 3, width: 260 }).children(
          Heading(h, { level: 4 }).children("feat: hover card"),
          MetadataList(h, { label: { position: "start" } }, [
            { label: "Author", children: "Ada Lovelace" },
            { label: "Files", children: "4 changed" },
            { label: "Checks", children: "All passed" },
          ]),
        ),
        hasHoverIndication: false,
        props: { open: model.open, side: "bottom", align: "start" },
        onEmit: {
          RequestedOpen: () => HoverCardContentMessage.RequestedOpen(),
          RequestedClose: () => HoverCardContentMessage.RequestedClose(),
          Settled: () => undefined,
        },
        view: (hoverCard) =>
          hoverCard
            .trigger({ delay: 300, closeDelay: 200 })
            .attr("href", "#pull-request-58")
            .children("pull request #58"),
      }),
      ".",
    ),
});
