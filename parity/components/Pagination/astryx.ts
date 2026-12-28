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
      onPageSizeChange: () => undefined,
    }),
};

/** The pagination with its page in state, as the gallery draws it. */
const LivePagination = ({ node }: { readonly node: NodeOf<"Pagination"> }) => {
  const [page, setPage] = useState(node.props.page);
  const [pageSize, setPageSize] = useState(node.props.pageSize);
  return createElement(loose(Pagination), {
    ...node.props,
    page,
    pageSize,
    onChange: setPage,
    onPageSizeChange: setPageSize,
  });
};

export const liveRenderers: Renderers = {
  Pagination: (node) => createElement(LivePagination, { node }),
};
