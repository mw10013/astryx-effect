import { Badge } from "@astryxdesign/core/Badge";
import { Selector } from "@astryxdesign/core/Selector";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import type { NodeOf } from "#parity/cases.ts";
import { glyphComponent, loose } from "#parity/shared/astryx.ts";

const badge = ({ label }: { readonly label: string }) =>
  createElement(loose(Badge), { label, variant: "blue" });

const iconOf = (icon: NodeOf<"Selector">["props"]["startIcon"]) =>
  icon === undefined || typeof icon === "string" ? icon : glyphComponent(icon);

const toAstryxSelectorProps = ({
  hasBadges,
  props,
  error,
  status,
  startIcon,
  ...look
}: NodeOf<"Selector">["props"]) => ({
  ...look,
  startIcon: iconOf(startIcon),
  ...(hasBadges === true && { renderOption: badge, renderValue: badge }),
  options: props.items,
  value: props.value ?? undefined,
  placeholder: props.placeholder,
  isDisabled: props.disabled,
  isReadOnly: props.readOnly,
  status: props.invalid === true ? { type: "error", message: error } : status,
  onChange: () => undefined,
  // A list the kit doesn't line up with the trigger goes on its `side`,
  // Astryx's `placement`.
  ...(props.alignItemWithTrigger === false && {
    placement: props.side === "top" ? "above" : "below",
  }),
});

export const renderers: Renderers = {
  Selector: (node) =>
    createElement(loose(Selector), toAstryxSelectorProps(node.props)),
};
