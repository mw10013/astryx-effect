import { Pagination } from "@astryxdesign/core/Pagination";
import { createElement, useState } from "react";

import type { Renderers } from "#parity/astryx.ts";
import type { NodeOf } from "#parity/cases.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Pagination: (node) =>
    createElement(loose(Pagination), {
      ...node.props,
      onChange: () => undefined,
    }),
};

/** The pagination with its page in state, as the gallery draws it. */
const LivePagination = ({ node }: { readonly node: NodeOf<"Pagination"> }) => {
  const [page, setPage] = useState(node.props.page);
  return createElement(loose(Pagination), {
    ...node.props,
    page,
    onChange: setPage,
  });
};

export const liveRenderers: Renderers = {
  Pagination: (node) => createElement(LivePagination, { node }),
};
