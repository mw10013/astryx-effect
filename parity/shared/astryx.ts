/** The Astryx-side helpers several components' renderers share. */
import {
  DropdownMenuDivider,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@astryxdesign/core/DropdownMenu";
import {
  type ComponentType,
  createElement,
  type ReactNode,
  type SVGProps,
} from "react";

import type { Glyph, GlyphNode } from "#astryx-effect/glyph.ts";
import type { NodeOf } from "#parity/cases.ts";

import type { MenuOption } from "./cases.ts";

/**
 * An Astryx component typed to take a case's props, which are the port's:
 * the same names and values, with optional ones `undefined`.
 */
export const loose = (component: unknown) =>
  component as ComponentType<Record<string, unknown>>;

export const isWeekday = (date: Date) =>
  date.getDay() !== 0 && date.getDay() !== 6;

/** An SVG attribute as React names it: `stroke-width` is `strokeWidth`. */
const reactName = (name: string) =>
  /^(?:aria|data)-/u.test(name)
    ? name
    : name.replaceAll(/[-:](?<letter>[a-z])/gu, (_, letter: string) =>
        letter.toUpperCase(),
      );

const reactAttrs = (attrs: Readonly<Record<string, string>>) =>
  Object.fromEntries(
    Object.entries(attrs).map(([name, value]) => [reactName(name), value]),
  );

const reactNode = (
  [tag, attrs, children = []]: GlyphNode,
  key: number,
): ReactNode =>
  createElement(
    tag,
    { ...reactAttrs(attrs), key },
    ...children.map((child, index) => reactNode(child, index)),
  );

/** A glyph as the SVG component Astryx's `Icon` takes. */
export const glyphComponent =
  (glyph: Glyph) =>
  (props: SVGProps<SVGSVGElement>): ReactNode =>
    createElement(
      "svg",
      {
        xmlns: "http://www.w3.org/2000/svg",
        ...reactAttrs(glyph.attrs),
        ...props,
      },
      ...glyph.nodes.map((node, index) => reactNode(node, index)),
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
