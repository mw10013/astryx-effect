import { svg } from "astryx-effect/glyph.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Token } from "astryx-effect/Token.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import { Hash as HashSvg, Tag as TagSvg } from "lucide-static";

const Hash = svg(HashSvg);
const Tag = svg(TagSvg);

const COLORS = [
  "default",
  "gray",
  "red",
  "orange",
  "yellow",
  "green",
  "teal",
  "cyan",
  "blue",
  "purple",
  "pink",
] as const;

export const TokenColors = Html.component({
  name: "TokenColors",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    VStack(h, { gap: 3, hAlign: "center" }).children(
      HStack(h, { gap: 2, wrap: "wrap", hAlign: "center" }).children(
        ...COLORS.map((color) => Token(h, { label: color, color })),
      ),
      HStack(h, { gap: 2, vAlign: "center" }).children(
        Token(h, { label: "Small", size: "sm" }),
        Token(h, { label: "Medium" }),
        Token(h, { label: "Large", size: "lg" }),
        Token(h, {
          label: "release",
          color: "purple",
          icon: Icon(h, { icon: Tag, size: "xsm" }),
        }),
        Token(h, {
          label: "Issues",
          icon: Icon(h, { icon: Hash, size: "xsm" }),
          endContent: "12",
        }),
      ),
    ),
});
