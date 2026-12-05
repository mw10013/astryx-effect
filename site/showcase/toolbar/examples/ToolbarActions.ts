import { Button } from "astryx-effect/Button.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Text } from "astryx-effect/Text.ts";
import { Toolbar } from "astryx-effect/Toolbar.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import {
  Copy as CopySvg,
  FolderInput as FolderInputSvg,
  Trash2 as Trash2Svg,
} from "lucide-static";

const Copy = svg(CopySvg);
const FolderInput = svg(FolderInputSvg);
const Trash2 = svg(Trash2Svg);

const Action = Schema.Literals(["copy", "move", "trash"]);

const ToolbarActionsMessage = UiSchema.TaggedEnum({
  Pressed: { action: Action },
});

export const ToolbarActions = Html.component({
  name: "ToolbarActions",
  model: Schema.Struct({ last: Schema.optional(Action) }),
  message: ToolbarActionsMessage,
}).make({
  init: () => ({}),
  update: ($, { action }) => $.evolve({ last: () => action }),
  view: (h, model) =>
    VStack(h, { gap: 3, width: 480 }).children(
      Toolbar(h, {
        label: "Image actions",
        dividers: ["top", "bottom"],
        props: {
          items: [{ value: "copy" }, { value: "move" }, { value: "trash" }],
        },
        startContent: (toolbar) => [
          Button(h, {
            label: "Copy",
            icon: Icon(h, { icon: Copy }),
            element: toolbar.button({
              element: h.button.on(
                "click",
                ToolbarActionsMessage.Pressed({ action: "copy" }),
              ),
              value: "copy",
            }),
          }),
          Button(h, {
            label: "Move",
            icon: Icon(h, { icon: FolderInput }),
            element: toolbar.button({
              element: h.button.on(
                "click",
                ToolbarActionsMessage.Pressed({ action: "move" }),
              ),
              value: "move",
            }),
          }),
        ],
        endContent: (toolbar) =>
          Button(h, {
            label: "Move to Trash",
            variant: "destructive",
            icon: Icon(h, { icon: Trash2 }),
            element: toolbar.button({
              element: h.button.on(
                "click",
                ToolbarActionsMessage.Pressed({ action: "trash" }),
              ),
              value: "trash",
            }),
          }),
      }),
      Text(h, { type: "supporting", color: "secondary" }).children(
        model.last === undefined
          ? "Nothing pressed yet"
          : `Pressed ${model.last}`,
      ),
    ),
});
