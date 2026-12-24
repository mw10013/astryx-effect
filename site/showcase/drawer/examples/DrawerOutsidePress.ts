import { Button } from "astryx-effect/Button.ts";
import { Drawer, DrawerHeader } from "astryx-effect/Drawer.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Layout, LayoutContent } from "astryx-effect/Layout.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const DrawerOutsidePressMessage = UiSchema.TaggedEnum({
  PressedOpen: { modal: Schema.Boolean },
  RequestedClose: {},
});

export const DrawerOutsidePress = Html.component({
  name: "DrawerOutsidePress",
  model: Schema.Struct({ open: Schema.Boolean, modal: Schema.Boolean }),
  message: DrawerOutsidePressMessage,
}).make({
  init: () => ({ open: false, modal: true }),
  update: {
    PressedOpen: ($, { modal }) => $.evolve({ open: true, modal }),
    RequestedClose: ($) => $.evolve({ open: false }),
  },
  view: (h, model) =>
    HStack(h, { gap: 2 }).children(
      Button(h, {
        label: "Edit profile",
        onPress: DrawerOutsidePressMessage.PressedOpen({ modal: true }),
      }),
      Button(h, {
        label: "Show help",
        onPress: DrawerOutsidePressMessage.PressedOpen({ modal: false }),
      }),
      Drawer(
        h,
        {
          width: 360,
          props: {
            open: model.open,
            modal: model.modal,
            disablePointerDismissal: true,
          },
          onEmit: {
            RequestedOpen: () => undefined,
            RequestedClose: () => DrawerOutsidePressMessage.RequestedClose(),
            Settled: () => undefined,
            Snapped: () => undefined,
          },
        },
        (drawer) =>
          Layout(h, {
            header: DrawerHeader(h, drawer, {
              title: model.modal ? "Profile" : "Help",
              hasClose: true,
            }),
            content: LayoutContent(h).children(
              model.modal
                ? "A press on the scrim keeps this open."
                : "The page beside this stays usable.",
            ),
          }),
      ),
    ),
});
