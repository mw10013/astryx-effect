import { Heading } from "astryx-effect/Heading.ts";
import { makeSegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const DisplayType = Schema.Literals(["display-1", "display-2", "display-3"]);
const TypeControl = makeSegmentedControl({ value: DisplayType });

const HeadingDisplayMessage = UiSchema.TaggedEnum({
  PickedType: { value: DisplayType },
});

export const HeadingDisplay = Html.component({
  name: "HeadingDisplay",
  model: Schema.Struct({ type: DisplayType }),
  message: HeadingDisplayMessage,
}).make({
  init: () => ({ type: "display-1" as const }),
  update: ($, { value }) => $.evolve({ type: () => value }),
  view: (h, model) =>
    VStack(h, { gap: 4 }).children(
      TypeControl(
        h,
        {
          label: "Display type",
          props: { value: model.type },
          onEmit: {
            Picked: ({ value }) => HeadingDisplayMessage.PickedType({ value }),
          },
        },
        [
          { value: "display-1", label: "Display 1" },
          { value: "display-2", label: "Display 2" },
          { value: "display-3", label: "Display 3" },
        ],
      ),
      VStack(h, { gap: 1 }).children(
        Heading(h, { level: 1, type: model.type }).children("$1.2M revenue"),
        Text(h, { type: "supporting" }).children(
          "Still an h1: the type sets the size, the level sets the element.",
        ),
      ),
    ),
});
