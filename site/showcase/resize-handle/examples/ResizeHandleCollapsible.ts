import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import {
  Layout,
  LayoutContent,
  LayoutHeader,
  LayoutPanel,
} from "astryx-effect/Layout.ts";
import { ResizeHandle } from "astryx-effect/ResizeHandle.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const CollapsibleMessage = UiSchema.TaggedEnum({
  ResizedFolders: { size: Schema.Number },
  ToggledFolders: { collapsed: Schema.Boolean },
});

export const ResizeHandleCollapsible = Html.component({
  name: "ResizeHandleCollapsible",
  model: Schema.Struct({ width: Schema.Number, collapsed: Schema.Boolean }),
  message: CollapsibleMessage,
}).make({
  init: () => ({ width: 200, collapsed: false }),
  update: {
    ResizedFolders: ($, { size }) => $.evolve({ width: size }),
    ToggledFolders: ($, { collapsed }) => $.evolve({ collapsed }),
  },
  view: (h, model) => {
    const resizable = {
      size: model.width,
      minSize: 160,
      maxSize: 360,
      collapsible: true,
      collapsed: model.collapsed,
    };
    return Card(h, {
      padding: 0,
      width: "100%",
      maxWidth: 720,
      height: 280,
    }).children(
      Layout(h, {
        header: LayoutHeader(
          h,
          { hasDivider: true, padding: 2 },
          Button(h, {
            label: model.collapsed ? "Show folders" : "Hide folders",
            size: "sm",
            variant: "secondary",
            onPress: CollapsibleMessage.ToggledFolders({
              collapsed: !model.collapsed,
            }),
          }),
        ),
        start: [
          LayoutPanel(h, {
            resizable,
            padding: 4,
            role: "navigation",
            label: "Folders",
          }).children(Text(h).children("Inbox, Drafts, Sent, Archive")),
          ResizeHandle(h, {
            resizable,
            hasDivider: true,
            label: "Resize folders",
            onEmit: {
              Resized: ({ size }) =>
                CollapsibleMessage.ResizedFolders({ size }),
              Committed: () => undefined,
              Toggled: ({ collapsed }) =>
                CollapsibleMessage.ToggledFolders({ collapsed }),
            },
          }),
        ],
        content: LayoutContent(h, { padding: 4, label: "Mail" }).children(
          Text(h).children("The mail takes the room the folders give up."),
        ),
      }),
    );
  },
});
