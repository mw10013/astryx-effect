import { AspectRatio } from "astryx-effect/AspectRatio.ts";
import { makeSegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { PICTURE } from "./picture.ts";

const Ratio = Schema.Literals(["16:9", "4:3", "1:1", "3:1"]);

const RATIOS = { "16:9": 16 / 9, "4:3": 4 / 3, "1:1": 1, "3:1": 3 } as const;

const RatioControl = makeSegmentedControl({ value: Ratio });

const AspectRatioRatiosMessage = UiSchema.TaggedEnum({
  PickedRatio: { value: Ratio },
});

export const AspectRatioRatios = Html.component({
  name: "AspectRatioRatios",
  model: Schema.Struct({ ratio: Ratio }),
  message: AspectRatioRatiosMessage,
}).make({
  init: () => ({ ratio: "16:9" as const }),
  update: ($, { value }) => $.evolve({ ratio: () => value }),
  view: (h, model) =>
    VStack(h, { gap: 4, width: 360 }).children(
      RatioControl(
        h,
        {
          label: "Ratio",
          props: { value: model.ratio },
          onEmit: {
            Picked: ({ value }) =>
              AspectRatioRatiosMessage.PickedRatio({ value }),
          },
        },
        Ratio.literals.map((ratio) => ({ value: ratio, label: ratio })),
      ),
      AspectRatio(
        h,
        { ratio: RATIOS[model.ratio], fit: "cover" },
        h.img.attr("src", PICTURE).attr("alt", "A sun between two bands"),
      ),
    ),
});
