import { DropdownMenu } from "astryx-effect/DropdownMenu.ts";
import { svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import { Ellipsis as EllipsisSvg } from "lucide-static";

const Ellipsis = svg(EllipsisSvg);

const actions = [
  { value: "open", label: "Open in new pane" },
  { value: "reveal", label: "Reveal in Finder" },
  { value: "copy-path", label: "Copy path" },
];

const DropdownMenuIconTriggerMessage = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
  Picked: { value: Schema.String },
});

export const DropdownMenuIconTrigger = Html.component({
  name: "DropdownMenuIconTrigger",
  model: Schema.Struct({
    open: Schema.Boolean,
    picked: Schema.NullOr(Schema.String),
  }),
  message: DropdownMenuIconTriggerMessage,
}).make({
  init: () => ({ open: false, picked: null }),
  update: {
    RequestedOpen: ($) => $.evolve({ open: true }),
    RequestedClose: ($) => $.evolve({ open: false }),
    Picked: ($, { value }) => $.evolve({ picked: value }),
  },
  view: (h, model) =>
    HStack(h, { gap: 3, vAlign: "center" }).children(
      model.picked !== null &&
        Text(h, { type: "supporting" }).children(
          `Picked ${actions.find(({ value }) => value === model.picked)?.label ?? model.picked}`,
        ),
      DropdownMenu(h, {
        menuWidth: 200,
        props: { open: model.open, items: actions, align: "end" },
        onEmit: {
          RequestedOpen: () => DropdownMenuIconTriggerMessage.RequestedOpen(),
          RequestedClose: () => DropdownMenuIconTriggerMessage.RequestedClose(),
          Picked: ({ value }) =>
            DropdownMenuIconTriggerMessage.Picked({ value }),
          Highlighted: () => undefined,
          RequestedQuery: () => undefined,
          Settled: () => undefined,
        },
        renderTrigger: ({ trigger }) =>
          IconButton(h, {
            label: "More actions",
            variant: "ghost",
            icon: Icon(h, { icon: Ellipsis }),
            element: trigger({ element: h.button }),
          }),
      }),
    ),
});
