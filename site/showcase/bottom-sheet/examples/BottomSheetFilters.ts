import { BottomSheet } from "astryx-effect/BottomSheet.ts";
import { Button } from "astryx-effect/Button.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const BottomSheetFiltersMessage = UiSchema.TaggedEnum({
  PressedFilters: {},
  RequestedClose: {},
});

export const BottomSheetFilters = Html.component({
  name: "BottomSheetFilters",
  model: Schema.Struct({ open: Schema.Boolean }),
  message: BottomSheetFiltersMessage,
}).make({
  init: () => ({ open: false }),
  update: {
    PressedFilters: ($) => $.evolve({ open: true }),
    RequestedClose: ($) => $.evolve({ open: false }),
  },
  view: (h, model) =>
    h.div.children(
      Button(h, {
        label: "Filters",
        onPress: BottomSheetFiltersMessage.PressedFilters(),
      }),
      BottomSheet(
        h,
        {
          label: "Filters",
          height: "hug",
          props: { open: model.open },
          onEmit: {
            RequestedOpen: () => undefined,
            RequestedClose: () => BottomSheetFiltersMessage.RequestedClose(),
            Settled: () => undefined,
            Snapped: () => undefined,
          },
        },
        (sheet) =>
          VStack(h, { gap: 3 }).children(
            Heading(h, { level: 3 }).children("Filters"),
            Text(h, { type: "body" }).children(
              "Show only the jobs that match every filter.",
            ),
            Button(h, {
              label: "Show results",
              variant: "primary",
              element: sheet.close(h.button),
            }),
          ),
      ),
    ),
});
