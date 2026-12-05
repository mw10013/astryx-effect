/** Draws every parity case with real Astryx, in React. */
import { AppShell } from "@astryxdesign/core/AppShell";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { ContextMenu } from "@astryxdesign/core/ContextMenu";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import {
  DropdownMenu,
  DropdownMenuDivider,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@astryxdesign/core/DropdownMenu";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Layout, LayoutContent, LayoutFooter } from "@astryxdesign/core/Layout";
import { Popover } from "@astryxdesign/core/Popover";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { Stack } from "@astryxdesign/core/Stack";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  ToggleButton,
  ToggleButtonGroup,
} from "@astryxdesign/core/ToggleButton";
import { Toolbar } from "@astryxdesign/core/Toolbar";
import { Tooltip } from "@astryxdesign/core/Tooltip";
import { TopNavItem } from "@astryxdesign/core/TopNav";
import { VStack } from "@astryxdesign/core/VStack";
import type { IconNode } from "lucide";
import {
  type ComponentType,
  createElement,
  type ReactNode,
  type SVGProps,
  useState,
} from "react";
import { createRoot } from "react-dom/client";

import {
  type ButtonProps,
  type Case,
  type Child,
  type CollapsibleProps,
  type ContextMenuProps,
  type DialogProps,
  type DropdownMenuProps,
  type LiveNode,
  liveNode,
  type MenuOption,
  type Node,
  type NodeOf,
  type NodeRegistry,
  type PopoverProps,
  type SegmentedControlItemProps,
  type SegmentedControlProps,
  type SelectorProps,
  type TextAreaProps,
  type TextInputProps,
  type ToggleButtonGroupProps,
  type ToolbarProps,
  type TooltipProps,
} from "./cases.ts";
import { shellFrame } from "./shell.ts";

/**
 * A Lucide glyph as the SVG component Astryx's `Icon` takes, drawn with
 * Lucide's own attributes, as `lucide-react` draws it.
 */
const lucide =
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

// The table's props are the ports', whose names and values match Astryx's.
const COMPONENTS = {
  Button,
  IconButton,
  Card,
  Stack,
  HStack,
  VStack,
  Text,
  SegmentedControl,
  SegmentedControlItem,
  TextInput,
  TextArea,
  Selector,
  Icon,
  TopNavItem,
  Banner,
} as unknown as Record<Node["component"], ComponentType<object>>;

const toAstryxButtonProps = ({ props, ...look }: ButtonProps) => ({
  ...look,
  isDisabled: props?.disabled,
  type: props?.type,
});

const toAstryxTextInputProps = ({
  props,
  error,
  status,
  ...look
}: TextInputProps | TextAreaProps) => ({
  ...look,
  value: props.value,
  isDisabled: props.disabled,
  status: props.invalid === true ? { type: "error", message: error } : status,
});

const toAstryxSelectorProps = ({
  props,
  error,
  status,
  ...look
}: SelectorProps) => ({
  ...look,
  options: props.items,
  value: props.value ?? undefined,
  placeholder: props.placeholder,
  isDisabled: props.disabled,
  isReadOnly: props.readOnly,
  status: props.invalid === true ? { type: "error", message: error } : status,
  onChange: () => undefined,
});

const toAstryxSegmentedControlProps = ({
  props,
  ...look
}: SegmentedControlProps) => ({
  ...look,
  value: props.value,
  isDisabled: props.disabled,
});

const toAstryxSegmentedControlItemProps = ({
  disabled,
  readOnly: _,
  ...look
}: SegmentedControlItemProps) => ({ ...look, isDisabled: disabled });

const propsOf = (node: Node): object =>
  node.component === "Button" || node.component === "IconButton"
    ? toAstryxButtonProps(node.props)
    : node.component === "TextInput" || node.component === "TextArea"
      ? { ...toAstryxTextInputProps(node.props), onChange: () => undefined }
      : node.component === "Selector"
        ? toAstryxSelectorProps(node.props)
        : node.component === "SegmentedControl"
          ? {
              ...toAstryxSegmentedControlProps(node.props),
              onChange: () => undefined,
            }
          : node.component === "SegmentedControlItem"
            ? toAstryxSegmentedControlItemProps(node.props)
            : node.component === "Icon"
              ? { ...node.props, icon: lucide(node.props.icon) }
              : node.component === "Banner"
                ? {
                    ...node.props,
                    collapsible: false,
                    endContent: node.props.endContent?.map((button) =>
                      createElement(D.Button, {
                        ...toAstryxButtonProps(button),
                        key: button.label,
                      }),
                    ),
                  }
                : node.component === "TopNavItem"
                  ? {
                      ...node.props,
                      icon:
                        node.props.icon === undefined
                          ? undefined
                          : createElement(Icon, {
                              icon: lucide(node.props.icon),
                              size: "sm",
                            }),
                    }
                  : node.props;

// The cases' props are the ports', which leave optional props `undefined`.
const D = {
  Dialog,
  DialogHeader,
  Layout,
  LayoutContent,
  LayoutFooter,
  HStack,
  Button,
  TextInput,
  TextArea,
  SegmentedControl,
  SegmentedControlItem,
  ToggleButtonGroup,
  ToggleButton,
  Popover,
} as unknown as Record<string, ComponentType<Record<string, unknown>>>;

const withoutHasClose = <
  T extends { readonly hasClose?: boolean | undefined },
>({
  hasClose: _,
  ...rest
}: T) => rest;

const dialog = (
  props: DialogProps,
  isOpen = true,
  onOpenChange: (isOpen: boolean) => void = () => undefined,
): ReactNode =>
  createElement(
    D.Dialog,
    {
      ...props.dialog,
      isInline: props.isModal !== true,
      isOpen,
      onOpenChange,
    },
    createElement(D.Layout, {
      header:
        props.header === undefined
          ? undefined
          : createElement(D.DialogHeader, {
              ...withoutHasClose(props.header),
              onOpenChange: props.header.hasClose ? onOpenChange : undefined,
            }),
      content: createElement(D.LayoutContent, null, props.body),
      footer:
        props.footer === undefined
          ? undefined
          : createElement(
              D.LayoutFooter,
              { hasDivider: props.footer.hasDivider },
              createElement(
                D.HStack,
                { gap: 2, hAlign: "end" },
                ...props.footer.buttons.map((button) =>
                  createElement(D.Button, {
                    ...toAstryxButtonProps(button),
                    key: button.label,
                  }),
                ),
              ),
            ),
    }),
  );

const tooltip = ({ content, side, align, button }: TooltipProps): ReactNode =>
  createElement(
    Tooltip,
    {
      content,
      placement: side === "bottom" ? "below" : "above",
      ...(align !== undefined && { alignment: align }),
    },
    createElement(D.Button, toAstryxButtonProps(button)),
  );

const toggleButtonGroup = ({
  props,
  items,
  ...look
}: ToggleButtonGroupProps): ReactNode =>
  createElement(
    D.ToggleButtonGroup,
    {
      ...look,
      ...(props.multiple === true
        ? { type: "multiple", value: props.value }
        : { type: "single", value: props.value[0] ?? null }),
      orientation: props.orientation,
      isDisabled: props.disabled,
      onChange: () => undefined,
    },
    ...items.map(({ disabled, ...item }) =>
      createElement(D.ToggleButton, {
        ...item,
        isDisabled: disabled,
        key: item.value,
      }),
    ),
  );

const popover = ({ button, ...look }: PopoverProps): ReactNode =>
  createElement(
    D.Popover,
    look,
    createElement(D.Button, toAstryxButtonProps(button)),
  );

// The cases' props are the ports', which leave optional props `undefined`.
const S = { AppShell, TabList, Tab } as unknown as Record<
  string,
  ComponentType<Record<string, unknown>>
>;

const appShell = (node: Extract<Node, { component: "AppShell" }>) => {
  const { topNav, banner, ...props } = node.props;
  return createElement(
    S.AppShell,
    {
      ...props,
      topNav: topNav === undefined ? undefined : render(topNav),
      banner: banner === undefined ? undefined : render(banner),
      xstyle: shellFrame.frame,
    },
    ...node.children.map(render),
  );
};

const tabList = (node: Extract<Node, { component: "TabList" }>) =>
  createElement(
    S.TabList,
    { ...node.props, role: "tablist", onChange: () => undefined },
    ...node.children.map(({ props: { icon, ...tab } }) =>
      createElement(S.Tab, {
        ...tab,
        key: tab.value,
        icon:
          icon === undefined
            ? undefined
            : createElement(Icon, { icon: lucide(icon), size: "sm" }),
      }),
    ),
  );

const M = {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuDivider,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  ContextMenu,
  Toolbar,
  Collapsible,
} as unknown as Record<string, ComponentType<Record<string, unknown>>>;

const menuRows = (options: readonly MenuOption[]): ReactNode[] =>
  options.map((option, index) =>
    "type" in option
      ? option.type === "divider"
        ? createElement(M.DropdownMenuDivider, {
            key: `divider:${String(index)}`,
          })
        : createElement(
            M.DropdownMenuRadioGroup,
            {
              key: `radio-group:${String(index)}`,
              label: option.label,
              value: option.items.find(({ checked }) => checked)?.value,
              onChange: () => undefined,
            },
            ...option.items.map((row) =>
              createElement(M.DropdownMenuRadioItem, {
                key: row.value,
                value: row.value,
                label: row.label,
                isDisabled: row.disabled,
              }),
            ),
          )
      : createElement(M.DropdownMenuItem, {
          key: option.value,
          label: option.label,
          isDisabled: option.disabled,
          variant: option.variant,
          endContent: option.endContent,
        }),
  );

const dropdownMenu = ({ trigger, items, menuWidth }: DropdownMenuProps) =>
  createElement(
    M.DropdownMenu,
    {
      menuWidth,
      renderTrigger: (props: object) =>
        createElement(D.Button, { ...props, label: trigger }),
    },
    ...menuRows(items),
  );

const contextMenu = ({ area, items, size, menuWidth }: ContextMenuProps) =>
  createElement(
    M.ContextMenu,
    { size, menuWidth, menuContent: menuRows(items) },
    createElement(D.Button, { label: area }),
  );

const buttons = (labels: readonly string[] | undefined) =>
  labels?.map((label) =>
    createElement(D.Button, { key: label, label, variant: "secondary" }),
  );

const toolbar = ({ start, center, end, ...look }: ToolbarProps) =>
  createElement(M.Toolbar, {
    ...look,
    startContent: buttons(start),
    centerContent: buttons(center),
    endContent: buttons(end),
  });

const collapsible = ({
  trigger,
  body,
  isOpen,
  isDisabled,
  chevronPosition,
}: CollapsibleProps) =>
  createElement(
    M.Collapsible,
    {
      trigger,
      isOpen,
      isDisabled,
      chevronPosition,
      onOpenChange: () => undefined,
    },
    body,
  );

/** Draws a child: the case's own components draw theirs through it. */
export type Render = (child: Child) => ReactNode;

/** How each node kind draws with Astryx's React components. */
export type Renderers = {
  readonly [K in keyof NodeRegistry]?: (
    node: NodeOf<K>,
    render: Render,
  ) => ReactNode;
};

type Draw = (node: Node, render: Render) => ReactNode;

/** Every `components/<Name>/astryx.ts`'s renderers, by node kind. */
const RENDERERS: Renderers = {};
for (const { renderers } of Object.values(
  import.meta.glob<{ readonly renderers: Renderers }>(
    "./components/*/astryx.ts",
    { eager: true },
  ),
))
  Object.assign(RENDERERS, renderers);

const render = (child: Child): ReactNode => {
  if (typeof child === "string") return child;
  const draw = (RENDERERS as Partial<Record<string, Draw>>)[child.component];
  return draw === undefined ? legacyRender(child) : draw(child, render);
};

const legacyRender = (child: Child): ReactNode =>
  typeof child === "string"
    ? child
    : child.component === "AppShell"
      ? appShell(child)
      : child.component === "TabList"
        ? tabList(child)
        : child.component === "Dialog"
          ? dialog(child.props)
          : child.component === "Tooltip"
            ? tooltip(child.props)
            : child.component === "ToggleButtonGroup"
              ? toggleButtonGroup(child.props)
              : child.component === "Popover"
                ? popover(child.props)
                : child.component === "DropdownMenu"
                  ? dropdownMenu(child.props)
                  : child.component === "ContextMenu"
                    ? contextMenu(child.props)
                    : child.component === "Toolbar"
                      ? toolbar(child.props)
                      : child.component === "Collapsible"
                        ? collapsible(child.props)
                        : createElement(
                            COMPONENTS[child.component],
                            propsOf(child),
                            ...child.children.map(render),
                          );

const Live = ({ node }: { readonly node: LiveNode }) => {
  const [isOpen, setOpen] = useState(false);
  const [value, setValue] = useState(
    node.component === "Dialog" ? "" : (node.props.props.value ?? ""),
  );
  if (node.component === "Dialog") {
    return createElement(
      "div",
      null,
      createElement(D.Button, {
        label: "Open dialog",
        onClick: () => {
          setOpen(true);
        },
      }),
      dialog(node.props, isOpen, setOpen),
    );
  }
  if (node.component === "TextInput" || node.component === "TextArea") {
    return createElement(D[node.component], {
      ...toAstryxTextInputProps(node.props),
      value,
      onChange: setValue,
    });
  }
  return createElement(
    D.SegmentedControl,
    { ...toAstryxSegmentedControlProps(node.props), value, onChange: setValue },
    ...node.children.map((item) =>
      createElement(D.SegmentedControlItem, {
        ...toAstryxSegmentedControlItemProps(item.props),
        key: item.props.value,
      }),
    ),
  );
};

export const draw = (item: Case, box: HTMLElement) => {
  createRoot(box).render(render(item.node));
};

export const drawLive = (item: Case, box: HTMLElement) => {
  const node = liveNode(item);
  if (node === undefined) throw new Error(`no live case ${item.id}`);
  createRoot(box).render(createElement(Live, { node }));
};
