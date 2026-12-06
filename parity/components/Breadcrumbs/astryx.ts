import { BreadcrumbItem, Breadcrumbs } from "@astryxdesign/core/Breadcrumbs";
import { createElement, Fragment } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose, menuRows } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Breadcrumbs: ({ props: { items, ...props } }) =>
    createElement(
      loose(Breadcrumbs),
      props,
      ...items.map((item) =>
        createElement(
          loose(BreadcrumbItem),
          {
            key: item.label,
            href: item.href,
            onClick: item.onClick === true ? () => undefined : undefined,
            isCurrent: item.isCurrent,
            startIcon: item.startIcon,
            menuSize: item.menuSize,
            menu:
              item.menu === undefined
                ? undefined
                : createElement(Fragment, null, ...menuRows(item.menu)),
          },
          item.label,
        ),
      ),
    ),
};
