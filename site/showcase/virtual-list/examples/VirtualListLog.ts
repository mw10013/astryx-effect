import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { VirtualList } from "astryx-effect/VirtualList.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as KitButton from "effect/ui/kit/Button";
import * as KitVirtualList from "effect/ui/kit/VirtualList";
import * as UiSchema from "effect/ui/UiSchema";

const COUNT = 10_000;

const eventAt = (index: number) => ({
  label: `Deploy ${String(index + 1)} ${index % 5 === 0 ? "failed" : "finished"}`,
  description:
    index % 5 === 0
      ? "The health check timed out after 30 seconds."
      : undefined,
});

const VirtualListLogMessage = UiSchema.TaggedEnum({
  PressedOldest: {},
  PressedLatest: {},
});

export const VirtualListLog = Html.component({
  name: "VirtualListLog",
  model: Schema.Struct({
    presses: Schema.Number,
    scrollTo: Schema.optional(KitVirtualList.VirtualListScrollTo),
  }),
  message: VirtualListLogMessage,
}).make({
  init: () => ({ presses: 0 }),
  // The kit scrolls once for each request that differs from the last, so the
  // press count lets a second press of one button scroll again.
  update: ($, message) => {
    const presses = $.model.presses + 1;
    return {
      presses,
      scrollTo: {
        id: presses,
        target:
          message._tag === "PressedLatest"
            ? { _tag: "End" as const }
            : { _tag: "Index" as const, index: 0 },
      },
    };
  },
  view: (h, model) =>
    VStack(h, { gap: 3, width: 480 }).children(
      HStack(h, { gap: 2 }).children(
        Button(h, {
          label: "Oldest",
          size: "sm",
          element: KitButton.Button(h, {
            element: h.button,
            onPress: VirtualListLogMessage.PressedOldest(),
          }),
        }),
        Button(h, {
          label: "Latest",
          size: "sm",
          element: KitButton.Button(h, {
            element: h.button,
            onPress: VirtualListLogMessage.PressedLatest(),
          }),
        }),
      ),
      Card(h, { padding: 0 }).children(
        VirtualList(
          h,
          {
            label: "Deploys",
            height: 280,
            density: "compact",
            hasDividers: true,
            props: {
              count: COUNT,
              itemSize: 32,
              initialCount: 12,
              scrollTo: model.scrollTo,
            },
          },
          eventAt,
        ),
      ),
    ),
});
