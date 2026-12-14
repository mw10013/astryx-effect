import { HStack } from "astryx-effect/HStack.ts";
import { InfoTip } from "astryx-effect/InfoTip.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const sizes = ["xsm", "sm", "md", "lg"] as const;

export const InfoTipSizes = Html.component({
  name: "InfoTipSizes",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    HStack(h, { gap: 2, vAlign: "center" }).children(
      sizes.map((size) =>
        InfoTip(h, { key: size, content: `The ${size} icon`, size }),
      ),
    ),
});
