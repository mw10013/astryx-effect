import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { Breadcrumbs } from "#astryx-effect/Breadcrumbs.ts";
import type { NodeOf } from "#parity/cases.ts";
import type { Renderers } from "#parity/effect.ts";

const BreadcrumbsMessage = UiSchema.TaggedEnum({
  RequestedMenu: { open: Schema.Boolean },
  Pressed: {},
});

/**
 * A case's trail, with its one menu's `open` in the Model, which grants each
 * request, as the app's callers hold theirs. The case's props travel as JSON.
 */
const HeldBreadcrumbs = Html.component({
  name: "HeldBreadcrumbs",
  props: Schema.Struct({ json: Schema.String }),
  model: Schema.Struct({ open: Schema.Boolean }),
  message: BreadcrumbsMessage,
}).make({
  init: () => ({ open: false }),
  update: {
    RequestedMenu: ($, { open }) => $.evolve({ open: () => open }),
    Pressed: ($) => $.model,
  },
  view: (h, model) => {
    const { items, ...props } = JSON.parse(
      h.props.json,
    ) as NodeOf<"Breadcrumbs">["props"];
    return Breadcrumbs(
      h,
      props,
      items.map((item) => ({
        children: item.label,
        href: item.href,
        isCurrent: item.isCurrent,
        startIcon: item.startIcon,
        menuSize: item.menuSize,
        onPress:
          item.onClick === true ? BreadcrumbsMessage.Pressed() : undefined,
        menu:
          item.menu === undefined
            ? undefined
            : {
                props: {
                  open: model.open,
                  items: item.menu.map(({ value, label, disabled }) => ({
                    value,
                    label,
                    disabled,
                  })),
                },
                onEmit: ({ _tag }) =>
                  _tag === "RequestedOpen" || _tag === "RequestedClose"
                    ? BreadcrumbsMessage.RequestedMenu({
                        open: _tag === "RequestedOpen",
                      })
                    : undefined,
              },
      })),
    );
  },
});

export const renderers: Renderers = {
  Breadcrumbs: (h, node) =>
    HeldBreadcrumbs(h, { props: { json: JSON.stringify(node.props) } }),
};
