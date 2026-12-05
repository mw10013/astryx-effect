import { Avatar } from "astryx-effect/Avatar.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const SIZES = ["xsm", "sm", "md", "lg", "xl"] as const;
const SHAPES = ["circle", "rounded", "square"] as const;

export const AvatarSizes = Html.component({
  name: "AvatarSizes",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    VStack(h, { gap: 4, hAlign: "center" }).children(
      HStack(h, { gap: 3, vAlign: "end", wrap: "wrap" }).children(
        ...SIZES.map((size) =>
          Avatar(h, { key: size, name: "Jane Doe", size }),
        ),
      ),
      HStack(h, { gap: 3, vAlign: "center" }).children(
        ...SHAPES.map((shape) =>
          Avatar(h, { key: shape, name: "Ada Lovelace", size: "lg", shape }),
        ),
      ),
    ),
});
