/** The port-side helpers several components' renderers share. */
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { Button } from "#astryx-effect/Button.ts";
import { ContextMenu } from "#astryx-effect/ContextMenu.ts";
import {
  DropdownMenu,
  type DropdownMenuOption,
} from "#astryx-effect/DropdownMenu.ts";
import type { NodeOf } from "#parity/cases.ts";

import type { MenuOption, MenuRow } from "./cases.ts";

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

/**
 * A case's menu, a `DropdownMenu` or a `ContextMenu`, with `open` in its
 * Model, which grants each request, as the app's callers hold theirs. The
 * case's props travel as JSON.
 */
export const HeldMenu = Html.component({
  name: "HeldMenu",
  props: Schema.Struct({ kind: Schema.String, json: Schema.String }),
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
    if (h.props.kind === "ContextMenu") {
      const props = JSON.parse(h.props.json) as NodeOf<"ContextMenu">["props"];
      return ContextMenu(h, {
        props: { open: model.open, items: kitItemsOf(props.items) },
        onEmit,
        items: lookOf(props.items),
        size: props.size,
        menuWidth: props.menuWidth,
        children: Button(h, { label: props.area }),
      });
    }
    const props = JSON.parse(h.props.json) as NodeOf<"DropdownMenu">["props"];
    return DropdownMenu(h, {
      props: {
        open: model.open,
        items: kitItemsOf(props.items),
        align: "start",
      },
      onEmit,
      items: lookOf(props.items),
      menuWidth: props.menuWidth,
      renderTrigger: ({ trigger }) =>
        Button(h, {
          label: props.trigger,
          element: trigger({ element: h.button }),
        }),
    });
  },
});
