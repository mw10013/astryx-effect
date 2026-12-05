import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { HStack } from "astryx-effect/HStack.ts";
import {
  Layout,
  LayoutContent,
  LayoutHeader,
  LayoutPanel,
} from "astryx-effect/Layout.ts";
import { List } from "astryx-effect/List.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const FOLDERS = ["Inbox", "Drafts", "Sent", "Archive"] as const;

const Folder = Schema.Literals(FOLDERS);

const LayoutPanelsMessage = UiSchema.TaggedEnum({
  PickedFolder: { folder: Folder },
  ToggledDetails: {},
});

export const LayoutPanels = Html.component({
  name: "LayoutPanels",
  model: Schema.Struct({ folder: Folder, isDetailsOpen: Schema.Boolean }),
  message: LayoutPanelsMessage,
}).make({
  init: () => ({ folder: "Inbox" as const, isDetailsOpen: true }),
  update: ($, message) =>
    LayoutPanelsMessage.match(message, {
      PickedFolder: ({ folder }) => $.evolve({ folder: () => folder }),
      ToggledDetails: () => $.evolve({ isDetailsOpen: (open) => !open }),
    }),
  view: (h, model) =>
    Card(h, { padding: 0, width: "100%", maxWidth: 720, height: 320 }).children(
      Layout(h, {
        header: LayoutHeader(
          h,
          { hasDivider: true, padding: 4 },
          HStack(h, { gap: 2, vAlign: "center", hAlign: "between" }).children(
            Text(h, { type: "label", weight: "semibold" }).children("Mail"),
            Button(h, {
              label: model.isDetailsOpen ? "Hide details" : "Show details",
              size: "sm",
              variant: "secondary",
              onPress: LayoutPanelsMessage.ToggledDetails(),
            }),
          ),
        ),
        start: LayoutPanel(h, {
          hasDivider: true,
          width: 180,
          padding: 2,
          role: "navigation",
          label: "Folders",
        }).children(
          List(
            h,
            {},
            FOLDERS.map((folder) => ({
              label: folder,
              isSelected: folder === model.folder,
              onPress: LayoutPanelsMessage.PickedFolder({ folder }),
            })),
          ),
        ),
        content: LayoutContent(h, { padding: 4, label: model.folder }).children(
          VStack(h, { gap: 2 }).children(
            Text(h, { type: "label", weight: "semibold" }).children(
              model.folder,
            ),
            Text(h, { type: "supporting", color: "secondary" }).children(
              "Pick a folder in the start panel. The end panel comes and goes with the header's button, and the content takes its room.",
            ),
          ),
        ),
        end: model.isDetailsOpen
          ? LayoutPanel(h, {
              hasDivider: true,
              width: 200,
              padding: 4,
              role: "complementary",
              label: "Details",
            }).children(
              VStack(h, { gap: 1 }).children(
                Text(h, { type: "label" }).children("Details"),
                Text(h, { type: "supporting", color: "secondary" }).children(
                  "12 messages, 3 unread",
                ),
              ),
            )
          : undefined,
      }),
    ),
});
