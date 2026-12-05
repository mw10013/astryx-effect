/** The Astryx-side helpers several components' renderers share. */
import {
  DropdownMenuDivider,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@astryxdesign/core/DropdownMenu";
import type { IconNode } from "lucide";
import {
  type ComponentType,
  createElement,
  type ReactNode,
  type SVGProps,
} from "react";

import type { NodeOf } from "#parity/cases.ts";

import type { MenuOption } from "./cases.ts";

/**
 * An Astryx component typed to take a case's props, which are the port's:
 * the same names and values, with optional ones `undefined`.
 */
export const loose = (component: unknown) =>
  component as ComponentType<Record<string, unknown>>;

/**
 * A Lucide glyph as the SVG component Astryx's `Icon` takes, drawn with
 * Lucide's own attributes, as `lucide-react` draws it.
 */
export const lucide =
  (node: IconNode) =>
  (props: SVGProps<SVGSVGElement>): ReactNode =>
    createElement(
      "svg",
      {
        xmlns: "http://www.w3.org/2000/svg",
        width: 24,
        height: 24,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 2,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        ...props,
      },
      ...node.map(([tag, attributes], index) =>
        createElement(tag, { ...attributes, key: index }),
      ),
    );

export const toAstryxButtonProps = ({
  props,
  ...look
}: NodeOf<"Button">["props"] | NodeOf<"IconButton">["props"]) => ({
  ...look,
  isDisabled: props?.disabled,
  type: props?.type,
});

export const toAstryxTextInputProps = ({
  props,
  error,
  status,
  ...look
}: NodeOf<"TextInput">["props"] | NodeOf<"TextArea">["props"]) => ({
  ...look,
  value: props.value,
  isDisabled: props.disabled,
  status: props.invalid === true ? { type: "error", message: error } : status,
});

/** A menu's rows, as `DropdownMenu` and `ContextMenu` both take them. */
export const menuRows = (options: readonly MenuOption[]): ReactNode[] =>
  options.map((option, index) =>
    "type" in option
      ? option.type === "divider"
        ? createElement(loose(DropdownMenuDivider), {
            key: `divider:${String(index)}`,
          })
        : createElement(
            loose(DropdownMenuRadioGroup),
            {
              key: `radio-group:${String(index)}`,
              label: option.label,
              value: option.items.find(({ checked }) => checked)?.value,
              onChange: () => undefined,
            },
            ...option.items.map((row) =>
              createElement(loose(DropdownMenuRadioItem), {
                key: row.value,
                value: row.value,
                label: row.label,
                isDisabled: row.disabled,
              }),
            ),
          )
      : createElement(loose(DropdownMenuItem), {
          key: option.value,
          label: option.label,
          isDisabled: option.disabled,
          variant: option.variant,
          endContent: option.endContent,
        }),
  );
