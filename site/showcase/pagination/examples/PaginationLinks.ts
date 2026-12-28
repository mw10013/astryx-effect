import { Pagination } from "astryx-effect/Pagination.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const PaginationLinksMessage = UiSchema.TaggedEnum({
  PageChanged: { page: Schema.Number },
});

export const PaginationLinks = Html.component({
  name: "PaginationLinks",
  model: Schema.Struct({ page: Schema.Number }),
  message: PaginationLinksMessage,
}).make({
  init: () => ({ page: 2 }),
  update: ($, { page }) => $.evolve({ page }),
  view: (h, model) =>
    h.div(
      Pagination(h, {
        page: model.page,
        totalPages: 6,
        label: "Article pages",
        getPageHref: (page) => `#article-page-${String(page)}`,
        onChange: (page) => PaginationLinksMessage.PageChanged({ page }),
      }),
    ),
});
