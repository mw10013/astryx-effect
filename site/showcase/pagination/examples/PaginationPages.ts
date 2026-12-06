import { Pagination } from "astryx-effect/Pagination.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const PaginationPagesMessage = UiSchema.TaggedEnum({
  PageChanged: { page: Schema.Number },
});

export const PaginationPages = Html.component({
  name: "PaginationPages",
  model: Schema.Struct({ page: Schema.Number }),
  message: PaginationPagesMessage,
}).make({
  init: () => ({ page: 5 }),
  update: ($, { page }) => $.evolve({ page }),
  view: (h, model) =>
    VStack(h, { gap: 2, hAlign: "start" }).children(
      Text(h, { type: "supporting", color: "secondary" }).children(
        `Rows ${String((model.page - 1) * 20 + 1)}–${String(model.page * 20)}`,
      ),
      Pagination(h, {
        page: model.page,
        totalItems: 200,
        pageSize: 20,
        onChange: (page) => PaginationPagesMessage.PageChanged({ page }),
      }),
    ),
});
