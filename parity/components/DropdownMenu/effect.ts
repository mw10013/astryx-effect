import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { Button } from "#astryx-effect/Button.ts";
import {
  DropdownMenu,
  type DropdownMenuOption,
} from "#astryx-effect/DropdownMenu.ts";
import { Icon } from "#astryx-effect/Icon.ts";
import type { Renderers } from "#parity/effect.ts";

import {
  type DropdownMenuCaseOption,
  DropdownMenuProps,
  type DropdownMenuRow,
} from "./cases.ts";

const SIDE = {
  above: "top",
  below: "bottom",
  start: "inline-start",
  end: "inline-end",
} as const;

const rowsOf = (options: readonly DropdownMenuCaseOption[]) =>
  options.flatMap((option): readonly DropdownMenuRow[] =>
    "type" in option
      ? option.type === "radio-group"
        ? option.items
        : option.type === "submenu"
          ? [option]
          : []
      : [option],
  );

const lookOf = (
  options: readonly DropdownMenuCaseOption[],
): DropdownMenuOption[] =>
  options.map((option) =>
    "type" in option
      ? option.type === "divider"
        ? option
        : option.type === "submenu"
          ? {
              type: "submenu",
              value: option.value,
              icon: option.icon,
              props: { open: false, items: option.items },
            }
          : {
              type: "radio-group",
              label: option.label,
              items: option.items.map(({ value }) => ({ value })),
            }
      : {
          value: option.value,
          variant: option.variant,
          endContent: option.endContent,
          icon: option.icon,
          description: option.description,
          href: option.href,
          target: option.target,
          rel: option.rel,
          hasCloseOnSelect: option.hasCloseOnSelect,
        },
  );

const Message = UiSchema.TaggedEnum({
  RequestedMenu: { open: Schema.Boolean },
});

/**
 * A case's `DropdownMenu`, with `open` in its Model, which grants each
 * request, as the app's callers hold theirs.
 */
const HeldDropdownMenu = Html.component({
  name: "HeldDropdownMenu",
  props: DropdownMenuProps,
  model: Schema.Struct({ open: Schema.Boolean }),
  message: Message,
}).make({
  init: () => ({ open: false }),
  update: ($, { open }) => $.evolve({ open }),
  view: (h, model) => {
    const props = h.props;
    return DropdownMenu(h, {
      props: {
        open: model.open,
        items: rowsOf(props.items).map(
          ({ value, label, disabled, checked }) => ({
            value,
            label,
            disabled,
            checked,
          }),
        ),
        side: SIDE[props.placement ?? "below"],
        align: props.alignment ?? "start",
      },
      onEmit: ({ _tag }) =>
        _tag === "RequestedOpen" || _tag === "RequestedClose"
          ? Message.RequestedMenu({ open: _tag === "RequestedOpen" })
          : undefined,
      items: lookOf(props.items),
      menuWidth: props.menuWidth,
      ...(props.button === undefined
        ? {
            renderTrigger: ({ trigger }) =>
              Button(h, {
                label: props.trigger,
                width: props.triggerWidth,
                element: trigger({ element: h.button }),
              }),
          }
        : {
            hasChevron: props.hasChevron,
            button: {
              ...props.button,
              label: props.trigger,
              icon:
                props.button.icon &&
                Icon(h, { icon: props.button.icon, size: "sm" }),
            },
          }),
    });
  },
});

export const renderers: Renderers = {
  DropdownMenu: (h, node) => HeldDropdownMenu(h, { props: node.props }),
};
