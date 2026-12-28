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
    draw(h, {
      ...node.props,
      onChange: () => undefined as never,
      onPageSizeChange: () => undefined as never,
    }),
};

const LiveMessage = UiSchema.TaggedEnum({
  PageChanged: { page: Schema.Number },
  PageSizeChanged: { pageSize: Schema.Number },
});

const propsOf = (node: unknown) => (node as NodeOf<"Pagination">).props;

/** The pagination with its page in its Model, as the gallery draws it. */
const LivePagination = Html.component({
  name: "LivePagination",
  props: Schema.Struct({ node: Schema.Unknown }),
  model: Schema.Struct({
    page: Schema.Number,
    pageSize: Schema.UndefinedOr(Schema.Number),
  }),
  message: LiveMessage,
}).make({
  init: ({ props }) => ({
    page: propsOf(props.node).page,
    pageSize: propsOf(props.node).pageSize,
  }),
  update: {
    PageChanged: ($, { page }) => $.evolve({ page }),
    PageSizeChanged: ($, { pageSize }) => $.evolve({ page: 1, pageSize }),
  },
  view: (h, { page, pageSize }) =>
    draw(h, {
      ...propsOf(h.props.node),
      page,
      pageSize,
      onChange: (page) => LiveMessage.PageChanged({ page }),
      onPageSizeChange: (pageSize) => LiveMessage.PageSizeChanged({ pageSize }),
    }),
});

export const liveRenderers: Renderers = {
  Pagination: (h, node) => LivePagination(h, { props: { node } }),
};
