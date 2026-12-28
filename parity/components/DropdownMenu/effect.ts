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

const rowsIn = (option: DropdownMenuCaseOption): readonly DropdownMenuRow[] => {
  if (!("type" in option)) return [option];
  switch (option.type) {
    case "divider": {
      return [];
    }
    case "radio-group": {
      return option.items;
    }
    case "group": {
      return option.items.flatMap(rowsIn);
    }
    case "submenu":
    case "checkbox": {
      return [option];
    }
  }
};

const lookOf = (option: DropdownMenuCaseOption): DropdownMenuOption => {
  if (!("type" in option)) {
    const {
      label: _label,
      disabled: _disabled,
      checked: _checked,
      ...look
    } = option;
    return look;
  }
  switch (option.type) {
    case "divider": {
      return option;
    }
    case "submenu": {
      return {
        type: "submenu",
        value: option.value,
        icon: option.icon,
        hasSpinner: option.hasSpinner,
        props: { open: false, items: option.items },
      };
    }
    case "radio-group": {
      return {
        type: "radio-group",
        label: option.label,
        items: option.items.map(({ value }) => ({ value })),
      };
    }
    case "group": {
      return {
        type: "group",
        title: option.title,
        items: option.items.map(lookOf),
      };
    }
    case "checkbox": {
      return {
        type: "checkbox",
        value: option.value,
        icon: option.icon,
        description: option.description,
        endContent: option.endContent,
      };
    }
  }
};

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
        query: props.filterFieldText === undefined ? undefined : "",
        items: props.items
          .flatMap(rowsIn)
          .map(({ value, label, disabled, checked }) => ({
            value,
            label,
            disabled,
            checked,
          })),
        side: SIDE[props.placement ?? "below"],
        align: props.alignment ?? "start",
      },
      onEmit: ({ _tag }) =>
        _tag === "RequestedOpen" || _tag === "RequestedClose"
          ? Message.RequestedMenu({ open: _tag === "RequestedOpen" })
          : undefined,
      items: props.items.map(lookOf),
      header: props.header,
      footer: props.footer,
      filterField:
        props.filterFieldText === undefined
          ? undefined
          : {
              label: props.filterFieldText,
              placeholder: props.filterFieldText,
            },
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
