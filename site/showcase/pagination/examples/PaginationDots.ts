import { Pagination } from "astryx-effect/Pagination.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const PaginationDotsMessage = UiSchema.TaggedEnum({
  PageChanged: { page: Schema.Number },
});

export const PaginationDots = Html.component({
  name: "PaginationDots",
  model: Schema.Struct({ page: Schema.Number }),
  message: PaginationDotsMessage,
}).make({
  init: () => ({ page: 2 }),
  update: ($, { page }) => $.evolve({ page }),
  view: (h, model) =>
    VStack(h, { gap: 2, hAlign: "center" }).children(
      Text(h, { type: "supporting", color: "secondary" }).children(
        `Slide ${String(model.page)} of 5`,
      ),
      Pagination(h, {
        page: model.page,
        totalPages: 5,
        variant: "dots",
        label: "Slides",
        onChange: (page) => PaginationDotsMessage.PageChanged({ page }),
      }),
    ),
});
