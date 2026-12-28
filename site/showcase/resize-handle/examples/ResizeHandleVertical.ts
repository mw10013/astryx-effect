import { Card } from "astryx-effect/Card.ts";
import {
  regionSize,
  type ResizableRegion,
  ResizableSize,
} from "astryx-effect/resizableRegion.ts";
import { ResizeHandle } from "astryx-effect/ResizeHandle.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const VerticalMessage = UiSchema.TaggedEnum({
  ResizedQuery: { size: Schema.Number },
});

export const ResizeHandleVertical = Html.component({
  name: "ResizeHandleVertical",
  model: Schema.Struct({ queryHeight: ResizableSize }),
  message: VerticalMessage,
}).make({
  init: () => ({ queryHeight: "50%" as const }),
  update: {
    ResizedQuery: ($, { size }) => $.evolve({ queryHeight: () => size }),
  },
  view: (h, model) => {
    const resizable: ResizableRegion = {
      size: model.queryHeight,
      snaps: [80, 140, 200],
      minSize: 80,
      maxSize: 200,
      direction: "vertical",
      basis: "container",
    };
    return Card(h, {
      padding: 0,
      width: "100%",
      maxWidth: 480,
      height: 280,
    }).children(
      VStack(h, { height: "100%" }).children(
        VStack(h, {
          padding: 4,
          height: regionSize(resizable),
        }).children(Text(h, { type: "label" }).children("Query")),
        ResizeHandle(h, {
          resizable,
          hasDivider: true,
          pillPlacement: "center",
          label: "Resize query",
          onEmit: {
            Resized: ({ size }) => VerticalMessage.ResizedQuery({ size }),
            Committed: () => undefined,
            Toggled: () => undefined,
          },
        }),
        VStack(h, { padding: 4 }).children(
          Text(h, { type: "label" }).children("Results"),
        ),
      ),
    );
  },
});
