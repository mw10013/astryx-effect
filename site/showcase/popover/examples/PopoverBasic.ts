import { Button } from "astryx-effect/Button.ts";
import { Popover } from "astryx-effect/Popover.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const PopoverBasicMessage = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
});

export const PopoverBasic = Html.component({
  name: "PopoverBasic",
  model: Schema.Struct({ open: Schema.Boolean }),
  message: PopoverBasicMessage,
}).make({
  init: () => ({ open: false }),
  update: {
    RequestedOpen: ($) => $.evolve({ open: true }),
    RequestedClose: ($) => $.evolve({ open: false }),
  },
  view: (h, model) =>
    Popover(h, {
      presentation: "auto",
      label: "Prompt library",
      content: "Saved prompts show here.",
      props: { open: model.open },
      onEmit: {
        RequestedOpen: () => PopoverBasicMessage.RequestedOpen(),
        RequestedClose: () => PopoverBasicMessage.RequestedClose(),
        Settled: () => undefined,
      },
      view: (popover) =>
        Button(h, {
          label: "Prompt library",
          variant: "secondary",
          element: popover.trigger({ element: h.button }),
        }),
    }),
});
