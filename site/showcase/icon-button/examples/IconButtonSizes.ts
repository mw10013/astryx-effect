import { svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import { Search as SearchSvg } from "lucide-static";

const Search = svg(SearchSvg);

export const IconButtonSizes = Html.component({
  name: "IconButtonSizes",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, { gap: 2, vAlign: "center" }).children(
      IconButton(h, {
        label: "Search",
        icon: Icon(h, { icon: Search }),
        size: "sm",
      }),
      IconButton(h, {
        label: "Search",
        icon: Icon(h, { icon: Search }),
        size: "md",
      }),
      IconButton(h, {
        label: "Search",
        icon: Icon(h, { icon: Search }),
        size: "lg",
      }),
    ),
});
