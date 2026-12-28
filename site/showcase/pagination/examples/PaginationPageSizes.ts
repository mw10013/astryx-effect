import { Pagination } from "astryx-effect/Pagination.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const PaginationPageSizesMessage = UiSchema.TaggedEnum({
  PageChanged: { page: Schema.Number },
  PageSizeChanged: { pageSize: Schema.Number },
});

export const PaginationPageSizes = Html.component({
  name: "PaginationPageSizes",
  model: Schema.Struct({ page: Schema.Number, pageSize: Schema.Number }),
  message: PaginationPageSizesMessage,
}).make({
  init: () => ({ page: 2, pageSize: 25 }),
  update: {
    PageChanged: ($, { page }) => $.evolve({ page }),
    PageSizeChanged: ($, { pageSize }) => $.evolve({ page: 1, pageSize }),
  },
  view: (h, model) =>
    h.div(
      Pagination(h, {
        page: model.page,
        totalItems: 1250,
        pageSize: model.pageSize,
        pageSizeOptions: [10, 25, 50],
        variant: "count",
        label: "Order pages",
        onChange: (page) => PaginationPageSizesMessage.PageChanged({ page }),
        onPageSizeChange: (pageSize) =>
          PaginationPageSizesMessage.PageSizeChanged({ pageSize }),
      }),
    ),
});
