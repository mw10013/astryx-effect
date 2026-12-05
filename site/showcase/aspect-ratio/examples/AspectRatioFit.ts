import { AspectRatio } from "astryx-effect/AspectRatio.ts";
import { makeSegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { PICTURE } from "./picture.ts";

const FitValue = Schema.Literals(["cover", "contain", "center"]);

const FitControl = makeSegmentedControl({ value: FitValue });

const AspectRatioFitMessage = UiSchema.TaggedEnum({
  PickedFit: { value: FitValue },
});

export const AspectRatioFit = Html.component({
  name: "AspectRatioFit",
  model: Schema.Struct({ fit: FitValue }),
  message: AspectRatioFitMessage,
}).make({
  init: () => ({ fit: "cover" as const }),
  update: ($, { value }) => $.evolve({ fit: () => value }),
  view: (h, model) =>
    VStack(h, { gap: 4, width: 280 }).children(
      FitControl(
        h,
        {
          label: "Fit",
          props: { value: model.fit },
          onEmit: {
            Picked: ({ value }) => AspectRatioFitMessage.PickedFit({ value }),
          },
        },
        FitValue.literals.map((fit) => ({ value: fit, label: fit })),
      ),
      AspectRatio(
        h,
        { ratio: 1, fit: model.fit },
        h.img
          .attr("src", PICTURE)
          .attr("alt", "A sun between two bands")
          .attr("width", "160"),
      ),
    ),
});
