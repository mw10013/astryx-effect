import { Icon } from "@astryxdesign/core/Icon";
import {
  createStaticSource,
  Typeahead,
  TypeaheadItem,
} from "@astryxdesign/core/Typeahead";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import type { NodeOf } from "#parity/cases.ts";
import { glyphComponent, loose } from "#parity/shared/astryx.ts";

type Item = NodeOf<"Typeahead">["props"]["props"]["items"][number];

const richItem = (item: {
  readonly auxiliaryData: Omit<Item, "value" | "label">;
}) => {
  const { icon, description, disabled } = item.auxiliaryData;
  return createElement(loose(TypeaheadItem), {
    item,
    description,
    isDisabled: disabled,
    icon:
      icon === undefined
        ? undefined
        : createElement(loose(Icon), {
            icon: typeof icon === "string" ? icon : glyphComponent(icon),
            size: "sm",
            color: "secondary",
          }),
  });
};

const toAstryxTypeaheadProps = ({
  props,
  error,
  status,
  startIcon,
  ...look
}: NodeOf<"Typeahead">["props"]) => {
  const items = props.items.map(({ value, label, ...auxiliaryData }) => ({
    id: value,
    label,
    auxiliaryData,
  }));
  const isRich = props.items.some(({ icon }) => icon !== undefined);
  return {
    ...look,
    startIcon: startIcon === undefined ? undefined : glyphComponent(startIcon),
    searchSource: createStaticSource(items),
    value: items.find((item) => item.id === props.value) ?? null,
    placeholder: props.placeholder,
    maxMenuItems: props.limit,
    isDisabled: props.disabled,
    debounceMs: 0,
    status: props.invalid === true ? { type: "error", message: error } : status,
    onChange: () => undefined,
    ...(isRich && { renderItem: richItem }),
  };
};

export const renderers: Renderers = {
  Typeahead: (node) =>
    createElement(loose(Typeahead), toAstryxTypeaheadProps(node.props)),
};
