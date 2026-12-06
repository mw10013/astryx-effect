import { Pagination } from "astryx-effect/Pagination.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const LAST_PAGE = 3;

const PaginationCursorMessage = UiSchema.TaggedEnum({
  PageChanged: { page: Schema.Number },
});

export const PaginationCursor = Html.component({
  name: "PaginationCursor",
  model: Schema.Struct({ page: Schema.Number }),
  message: PaginationCursorMessage,
}).make({
  init: () => ({ page: 1 }),
  update: ($, { page }) => $.evolve({ page }),
  view: (h, model) =>
    VStack(h, { gap: 2, hAlign: "start" }).children(
      Text(h, { type: "supporting", color: "secondary" }).children(
        `Page ${String(model.page)}`,
      ),
      Pagination(h, {
        page: model.page,
        hasMore: model.page < LAST_PAGE,
        variant: "none",
        label: "Activity pages",
        onChange: (page) => PaginationCursorMessage.PageChanged({ page }),
      }),
    ),
});
