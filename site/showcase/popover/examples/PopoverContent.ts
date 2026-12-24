import { Button } from "astryx-effect/Button.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Popover } from "astryx-effect/Popover.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const PopoverContentMessage = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
  CopiedLink: {},
});

export const PopoverContent = Html.component({
  name: "PopoverContent",
  model: Schema.Struct({ open: Schema.Boolean, copied: Schema.Boolean }),
  message: PopoverContentMessage,
}).make({
  init: () => ({ open: false, copied: false }),
  update: {
    RequestedOpen: ($) => $.evolve({ open: true }),
    RequestedClose: ($) => $.evolve({ open: false }),
    CopiedLink: ($) => $.evolve({ open: false, copied: true }),
  },
  view: (h, model) =>
    HStack(h, { gap: 3, vAlign: "center" }).children(
      Popover(h, {
        width: 280,
        padding: 4,
        content: ({ title, description, close }) =>
          VStack(h, { gap: 3 }).children(
            VStack(h, { gap: 1 }).children(
              title(Heading(h, { level: 4 })).children("Share folder"),
              description(Text(h, { as: "p", type: "supporting" })).children(
                "Anyone with the link can view the images in this folder.",
              ),
            ),
            HStack(h, { gap: 2, hAlign: "end" }).children(
              Button(h, {
                label: "Close",
                variant: "ghost",
                size: "sm",
                element: close(h.button),
              }),
              Button(h, {
                label: "Copy link",
                variant: "primary",
                size: "sm",
                onPress: PopoverContentMessage.CopiedLink(),
              }),
            ),
          ),
        props: { open: model.open },
        onEmit: {
          RequestedOpen: () => PopoverContentMessage.RequestedOpen(),
          RequestedClose: () => PopoverContentMessage.RequestedClose(),
          Settled: () => undefined,
        },
        view: (popover) =>
          Button(h, {
            label: "Share",
            element: popover.trigger({ element: h.button }),
          }),
      }),
      model.copied && Text(h, { type: "supporting" }).children("Link copied"),
    ),
});
