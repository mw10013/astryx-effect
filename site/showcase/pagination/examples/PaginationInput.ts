import { Pagination } from "astryx-effect/Pagination.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const PaginationInputMessage = UiSchema.TaggedEnum({
  PageChanged: { page: Schema.Number },
});

export const PaginationInput = Html.component({
  name: "PaginationInput",
  model: Schema.Struct({ page: Schema.Number }),
  message: PaginationInputMessage,
}).make({
  init: () => ({ page: 3 }),
  update: ($, { page }) => $.evolve({ page }),
  view: (h, model) =>
    h.div(
      Pagination(h, {
        page: model.page,
        totalPages: 48,
        variant: "input",
        label: "Report pages",
        onChange: (page) => PaginationInputMessage.PageChanged({ page }),
      }),
    ),
});
