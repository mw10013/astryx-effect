import { svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { IconButton } from "astryx-effect/IconButton.ts";
import type * as Html from "effect/ui/html/Html";
import { Search as SearchSvg } from "lucide-static";

const Search = svg(SearchSvg);

export const IconButtonSizes = <M>(h: Html.H<M>) =>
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
  );
