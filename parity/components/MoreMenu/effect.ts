import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { MoreMenu } from "#astryx-effect/MoreMenu.ts";
import type { Renderers } from "#parity/effect.ts";

import { MoreMenuProps } from "./cases.ts";

const Message = UiSchema.TaggedEnum({
  RequestedMenu: { open: Schema.Boolean },
});

/**
 * A case's `MoreMenu`, with `open` in its Model, which grants each request,
 * as the app's callers hold theirs.
 */
const HeldMoreMenu = Html.component({
  name: "HeldMoreMenu",
  props: MoreMenuProps,
  model: Schema.Struct({ open: Schema.Boolean }),
  message: Message,
}).make({
  init: () => ({ open: false }),
  update: ($, { open }) => $.evolve({ open }),
  view: (h, model) => {
    const { items, isDisabled, ...look } = h.props;
    return MoreMenu(h, {
      ...look,
      props: {
        open: model.open,
        disabled: isDisabled,
        items: items.flatMap((option) =>
          "type" in option
            ? []
            : [
                {
                  value: option.value,
                  label: option.label,
                  disabled: option.disabled,
                },
              ],
        ),
      },
      onEmit: ({ _tag }) =>
        _tag === "RequestedOpen" || _tag === "RequestedClose"
          ? Message.RequestedMenu({ open: _tag === "RequestedOpen" })
          : undefined,
      items: items.map((option) =>
        "type" in option
          ? option
          : {
              value: option.value,
              variant: option.variant,
              endContent: option.endContent,
            },
      ),
    });
  },
});

export const renderers: Renderers = {
  MoreMenu: (h, node) => HeldMoreMenu(h, { props: node.props }),
};
