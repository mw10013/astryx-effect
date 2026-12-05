import { Button } from "astryx-effect/Button.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { VisuallyHidden } from "astryx-effect/VisuallyHidden.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const VisuallyHiddenLiveRegionMessage = UiSchema.TaggedEnum({ Saved: {} });

export const VisuallyHiddenLiveRegion = Html.component({
  name: "VisuallyHiddenLiveRegion",
  model: Schema.Struct({ saves: Schema.Number }),
  message: VisuallyHiddenLiveRegionMessage,
}).make({
  init: () => ({ saves: 0 }),
  update: ($) => $.evolve({ saves: (saves) => saves + 1 }),
  view: (h, model) =>
    HStack(h, { gap: 3, vAlign: "center" }).children(
      Button(h, {
        label: "Save draft",
        onPress: VisuallyHiddenLiveRegionMessage.Saved(),
      }),
      Text(h, { type: "supporting" }).children(
        "A screen reader announces each save.",
      ),
      VisuallyHidden(h, { as: "div" })
        .attr("aria-live", "polite")
        .children(
          model.saves === 0 ? "" : `Saved draft ${String(model.saves)}`,
        ),
    ),
});
