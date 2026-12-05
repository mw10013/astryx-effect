import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import { Pencil, Plus, Settings, Trash } from "lucide";

export const IconButtonVariants = Html.component({
  name: "IconButtonVariants",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, { gap: 2, wrap: "wrap" }).children(
      IconButton(h, {
        label: "Add",
        icon: Icon(h, { icon: Plus }),
        variant: "primary",
      }),
      IconButton(h, {
        label: "Edit",
        icon: Icon(h, { icon: Pencil }),
        variant: "secondary",
      }),
      IconButton(h, {
        label: "Settings",
        icon: Icon(h, { icon: Settings }),
        variant: "ghost",
      }),
      IconButton(h, {
        label: "Delete",
        icon: Icon(h, { icon: Trash }),
        variant: "destructive",
      }),
    ),
});
