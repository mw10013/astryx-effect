import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { MultiSelector } from "@astryxdesign/core/MultiSelector";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import type { NodeOf } from "#parity/cases.ts";
import { glyphComponent, loose } from "#parity/shared/astryx.ts";

type Listed = NodeOf<"MultiSelector">["props"]["options"][number];

const withAction = (option: Listed) =>
  typeof option === "string" ||
  !("value" in option) ||
  option.action === undefined
    ? option
    : {
        ...option,
        action: createElement(loose(IconButton), {
          label: option.action.label,
          icon: createElement(loose(Icon), {
            icon:
              typeof option.action.icon === "string"
                ? option.action.icon
                : glyphComponent(option.action.icon),
            size: "sm",
          }),
          variant: "ghost",
          size: "sm",
        }),
      };

const toAstryxMultiSelectorProps = ({
  props,
  error,
  status,
  startIcon,
  options,
  ...look
}: NodeOf<"MultiSelector">["props"]) => ({
  ...look,
  options: options.map(withAction),
  startIcon:
    startIcon === undefined || typeof startIcon === "string"
      ? startIcon
      : glyphComponent(startIcon),
  value: props.value,
  isDisabled: props.disabled,
  isReadOnly: props.readOnly,
  status: props.invalid === true ? { type: "error", message: error } : status,
  onChange: () => undefined,
});

export const renderers: Renderers = {
  MultiSelector: (node) =>
    createElement(loose(MultiSelector), toAstryxMultiSelectorProps(node.props)),
};
