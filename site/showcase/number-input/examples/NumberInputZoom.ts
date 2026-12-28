import { svg } from "astryx-effect/glyph.ts";
import { NumberInput } from "astryx-effect/NumberInput.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import { ZoomIn as ZoomInSvg } from "lucide-static";

const NumberInputZoomMessage = UiSchema.TaggedEnum({
  UpdatedZoom: { value: Schema.NullOr(Schema.Number) },
});

export const NumberInputZoom = Html.component({
  name: "NumberInputZoom",
  model: Schema.Struct({ zoom: Schema.NullOr(Schema.Number) }),
  message: NumberInputZoomMessage,
}).make({
  init: () => ({ zoom: 100 }),
  update: ($, { value }) => $.evolve({ zoom: () => value }),
  view: (h, model) =>
    NumberInput(h, {
      label: "Zoom",
      startIcon: svg(ZoomInSvg),
      units: "%",
      width: 160,
      props: {
        value: model.zoom,
        min: 10,
        max: 400,
        step: 10,
        allowWheelScrub: true,
      },
      onEmit: {
        Updated: ({ value }) => NumberInputZoomMessage.UpdatedZoom({ value }),
        Committed: () => undefined,
      },
    }),
});
