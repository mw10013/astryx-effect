import { Card } from "astryx-effect/Card.ts";
import { Layout, LayoutContent, LayoutPanel } from "astryx-effect/Layout.ts";
import { ResizeHandle } from "astryx-effect/ResizeHandle.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const DetailsPanelMessage = UiSchema.TaggedEnum({
  ResizedDetails: { size: Schema.Number },
});

export const ResizeHandleDetailsPanel = Html.component({
  name: "ResizeHandleDetailsPanel",
  model: Schema.Struct({ detailsWidth: Schema.Number }),
  message: DetailsPanelMessage,
}).make({
  init: () => ({ detailsWidth: 260 }),
  update: {
    ResizedDetails: ($, { size }) => $.evolve({ detailsWidth: size }),
  },
  view: (h, model) => {
    const resizable = { size: model.detailsWidth, minSize: 200, maxSize: 400 };
    return Card(h, {
      padding: 0,
      width: "100%",
      maxWidth: 720,
      height: 280,
    }).children(
      Layout(h, {
        content: LayoutContent(h, { padding: 4, label: "Task" }).children(
          Text(h).children(
            "Drag the line, or focus it and press the left and right arrows.",
          ),
        ),
        end: [
          ResizeHandle(h, {
            resizable,
            isReversed: true,
            isAlwaysVisible: false,
            label: "Resize task details",
            onEmit: {
              Resized: ({ size }) =>
                DetailsPanelMessage.ResizedDetails({ size }),
              Committed: () => undefined,
              Toggled: () => undefined,
            },
          }),
          LayoutPanel(h, {
            resizable,
            hasDivider: true,
            padding: 4,
            role: "complementary",
            label: "Task details",
          }).children(
            VStack(h, { gap: 1 }).children(
              Text(h, { type: "label" }).children("Task details"),
              Text(h, { type: "supporting", color: "secondary" }).children(
                `${String(model.detailsWidth)} pixels wide`,
              ),
            ),
          ),
        ],
      }),
    );
  },
});
