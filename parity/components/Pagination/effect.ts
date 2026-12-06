import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { Pagination, type PaginationProps } from "#astryx-effect/Pagination.ts";
import type { NodeOf } from "#parity/cases.ts";
import type { Renderers } from "#parity/effect.ts";

// Every case has pages, so the pagination always draws; the empty span
// stands in for the nothing it draws with none.
const draw = <M>(h: Html.H<M>, props: PaginationProps<M>) =>
  Pagination(h, props) ?? h.span;

export const renderers: Renderers = {
  // Parity draws a still frame, so the controls' messages are never sent.
  Pagination: (h, node) =>
    draw(h, { ...node.props, onChange: () => undefined as never }),
};

const LiveMessage = UiSchema.TaggedEnum({
  PageChanged: { page: Schema.Number },
});

/** The pagination with its page in its Model, as the gallery draws it. */
const LivePagination = Html.component({
  name: "LivePagination",
  props: Schema.Struct({ node: Schema.Unknown }),
  model: Schema.Struct({ page: Schema.Number }),
  message: LiveMessage,
}).make({
  init: ({ props }) => ({
    page: (props.node as NodeOf<"Pagination">).props.page,
  }),
  update: ($, { page }) => $.evolve({ page }),
  view: (h, model) =>
    draw(h, {
      ...(h.props.node as NodeOf<"Pagination">).props,
      page: model.page,
      onChange: (page) => LiveMessage.PageChanged({ page }),
    }),
});

export const liveRenderers: Renderers = {
  Pagination: (h, node) => LivePagination(h, { props: { node } }),
};
