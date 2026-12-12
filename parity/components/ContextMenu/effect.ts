import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { Button } from "#astryx-effect/Button.ts";
import { ContextMenu } from "#astryx-effect/ContextMenu.ts";
import type { DropdownMenuOption } from "#astryx-effect/DropdownMenu.ts";
import type { Renderers } from "#parity/effect.ts";
import type { MenuOption, MenuRow } from "#parity/shared/cases.ts";

import { ContextMenuProps } from "./cases.ts";

/** The kit items of a menu's options, in order. */
const menuRowsOf = (options: readonly MenuOption[]): MenuRow[] =>
  options.flatMap((option) =>
    "type" in option
      ? option.type === "radio-group"
        ? [...option.items]
        : []
      : [option],
  );

const lookOf = (options: readonly MenuOption[]): DropdownMenuOption[] =>
  options.map((option) =>
    "type" in option
      ? option.type === "divider"
        ? option
        : {
            type: "radio-group",
            label: option.label,
            items: option.items.map(({ value }) => ({ value })),
          }
      : {
          value: option.value,
          variant: option.variant,
          endContent: option.endContent,
        },
  );

const kitItemsOf = (options: readonly MenuOption[]) =>
  menuRowsOf(options).map(({ value, label, disabled, checked }) => ({
    value,
    label,
    disabled,
    checked,
  }));

const MenuMessage = UiSchema.TaggedEnum({
  RequestedMenu: { open: Schema.Boolean },
});

/** Grants each request to open or close the context menu. */
const HeldMenu = Html.component({
  name: "HeldMenu",
  props: ContextMenuProps,
  model: Schema.Struct({ open: Schema.Boolean }),
  message: MenuMessage,
}).make({
  init: () => ({ open: false }),
  update: ($, { open }) => $.evolve({ open }),
  view: (h, model) => {
    const onEmit = ({ _tag }: { readonly _tag: string }) =>
      _tag === "RequestedOpen" || _tag === "RequestedClose"
        ? MenuMessage.RequestedMenu({ open: _tag === "RequestedOpen" })
        : undefined;
    const props = h.props;
    return ContextMenu(h, {
      props: { open: model.open, items: kitItemsOf(props.items) },
      onEmit,
      items: lookOf(props.items),
      size: props.size,
      menuWidth: props.menuWidth,
      children: Button(h, { label: props.area }),
    });
  },
});

export const renderers: Renderers = {
  ContextMenu: (h, node) =>
    HeldMenu(h, {
      props: node.props,
    }),
};
