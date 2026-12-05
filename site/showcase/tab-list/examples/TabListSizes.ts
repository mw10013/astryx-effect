import { makeTabList } from "astryx-effect/TabList.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const Size = Schema.Literals(["sm", "md", "lg"]);

const Period = Schema.Literals(["day", "week", "month"]);

const PeriodTabList = makeTabList({ value: Period });

const TabListSizesMessage = UiSchema.TaggedEnum({
  SelectedPeriod: { size: Size, value: Period },
});

export const TabListSizes = Html.component({
  name: "TabListSizes",
  model: Schema.Struct({ sm: Period, md: Period, lg: Period }),
  message: TabListSizesMessage,
}).make({
  init: () => ({ sm: "day", md: "day", lg: "day" }) as const,
  update: ($, { size, value }) => ({ ...$.model, [size]: value }),
  view: (h, model) =>
    VStack(h, { gap: 4 }).children(
      Size.literals.map((size) =>
        PeriodTabList(
          h,
          {
            key: size,
            "aria-label": `Calendar view, ${size}`,
            size,
            props: { value: model[size] },
            onEmit: {
              Selected: ({ value }) =>
                TabListSizesMessage.SelectedPeriod({ size, value }),
            },
          },
          [
            { value: "day", label: "Day" },
            { value: "week", label: "Week" },
            { value: "month", label: "Month" },
          ],
        ),
      ),
    ),
});
