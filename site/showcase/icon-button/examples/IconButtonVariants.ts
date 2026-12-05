import { svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import {
  Pencil as PencilSvg,
  Plus as PlusSvg,
  Settings as SettingsSvg,
  Trash as TrashSvg,
} from "lucide-static";

const Pencil = svg(PencilSvg);
const Plus = svg(PlusSvg);
const Settings = svg(SettingsSvg);
const Trash = svg(TrashSvg);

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
