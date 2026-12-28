import { BottomSheet } from "astryx-effect/BottomSheet.ts";
import { Button } from "astryx-effect/Button.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as KitDrawer from "effect/ui/kit/Drawer";
import * as UiSchema from "effect/ui/UiSchema";

const STOPS = Array.from(
  { length: 30 },
  (_, index) => `Stop ${String(index + 1)}`,
);

const BottomSheetSnapPointsMessage = UiSchema.TaggedEnum({
  PressedStops: {},
  RequestedClose: {},
  Snapped: { snapPoint: KitDrawer.DrawerSnapPoint },
});

export const BottomSheetSnapPoints = Html.component({
  name: "BottomSheetSnapPoints",
  model: Schema.Struct({
    open: Schema.Boolean,
    snapPoint: KitDrawer.DrawerSnapPoint,
  }),
  message: BottomSheetSnapPointsMessage,
}).make({
  init: () => ({ open: false, snapPoint: 0.5 }),
  update: {
    PressedStops: ($) => $.evolve({ open: true, snapPoint: 0.5 }),
    RequestedClose: ($) => $.evolve({ open: false }),
    Snapped: ($, { snapPoint }) => $.evolve({ snapPoint }),
  },
  view: (h, model) =>
    h.div.children(
      Button(h, {
        label: "Stops",
        onPress: BottomSheetSnapPointsMessage.PressedStops(),
      }),
      BottomSheet(
        h,
        {
          label: "Stops",
          height: "tall",
          props: {
            open: model.open,
            snapPoints: [0.5, 1],
            snapPoint: model.snapPoint,
          },
          onEmit: {
            RequestedOpen: () => undefined,
            RequestedClose: () => BottomSheetSnapPointsMessage.RequestedClose(),
            Settled: () => undefined,
            Snapped: ({ snapPoint }) =>
              BottomSheetSnapPointsMessage.Snapped({ snapPoint }),
          },
        },
        (sheet) =>
          VStack(h, { gap: 3 }).children(
            Button(h, {
              label: model.snapPoint === 1 ? "Show less" : "Show more",
              element: sheet.snapTrigger(h.button),
            }),
            STOPS.map((stop) => Text(h, { type: "body" }).children(stop)),
          ),
      ),
    ),
});
