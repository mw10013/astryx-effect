import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import { Download, RefreshCw } from "lucide";

export const IconButtonStates = Html.component({
  name: "IconButtonStates",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, { gap: 2, wrap: "wrap" }).children(
      IconButton(h, {
        label: "Download",
        icon: Icon(h, { icon: Download }),
        props: { disabled: true },
      }),
      IconButton(h, {
        label: "Refreshing",
        icon: Icon(h, { icon: RefreshCw }),
        variant: "primary",
        isLoading: true,
      }),
    ),
});
