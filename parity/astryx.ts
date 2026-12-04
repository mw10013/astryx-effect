/** Draws every parity case with real Astryx, in React. */
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Layout, LayoutContent, LayoutFooter } from "@astryxdesign/core/Layout";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Stack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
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
  type BehaviorNode,
  behaviorOf,
  initialOwned,
  type Owned,
  stateOf,
} from "./behavior.ts";
import { boxes } from "./boxes.ts";
import type { Child, DialogProps, Node } from "./cases.ts";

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
  Spinner,
  Icon,
  TopNavItem,
  Banner,
} as unknown as Record<Node["component"], ComponentType<object>>;

const propsOf = (node: Node): object =>
  node.component === "TextInput"
    ? { ...node.props, onChange: () => undefined }
    : node.component === "Icon"
      ? { ...node.props, icon: lucide(node.props.icon) }
      : node.component === "Banner"
        ? {
            ...node.props,
            collapsible: false,
            endContent: node.props.endContent?.map((button) =>
              createElement(D.Button, { ...button, key: button.label }),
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
  SegmentedControl,
  SegmentedControlItem,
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
                  createElement(D.Button, { ...button, key: button.label }),
                ),
              ),
            ),
    }),
  );

const render = (child: Child): ReactNode =>
  typeof child === "string"
    ? child
    : child.component === "Dialog"
      ? dialog(child.props)
      : createElement(
          COMPONENTS[child.component],
          propsOf(child),
          ...child.children.map(render),
        );

const Behavior = ({ node }: { readonly node: BehaviorNode }) => {
  const [owned, setOwned] = useState(() => initialOwned(node));
  const change = (next: Partial<Owned>) => {
    setOwned((current) => ({ ...current, ...next }));
  };
  const subject =
    node.component === "Dialog"
      ? [
          createElement(D.Button, {
            key: "trigger",
            label: "Open dialog",
            onClick: () => {
              change({ isOpen: true });
            },
          }),
          createElement(
            "div",
            { key: "dialog" },
            dialog(node.props, owned.isOpen, (isOpen) => {
              change({ isOpen });
            }),
          ),
        ]
      : node.component === "Button"
        ? createElement(D.Button, {
            ...node.props,
            onClick: () => {
              setOwned((current) => ({
                ...current,
                presses: current.presses + 1,
              }));
            },
          })
        : node.component === "TextInput"
          ? createElement(D.TextInput, {
              ...node.props,
              value: owned.value,
              onChange: (value: string) => {
                change({ value });
              },
            })
          : createElement(
              D.SegmentedControl,
              {
                ...node.props,
                value: owned.value,
                onChange: (value: string) => {
                  change({ value });
                },
              },
              ...node.children.map((item) =>
                createElement(D.SegmentedControlItem, {
                  ...item.props,
                  key: item.props.value,
                }),
              ),
            );
  return createElement(
    "div",
    { "data-behavior-state": stateOf(node, owned) },
    createElement("button", { key: "before" }, "Before"),
    subject,
    createElement("button", { key: "after" }, "After"),
  );
};

const behavior = behaviorOf();
if (behavior === undefined) {
  for (const [item, box] of boxes()) createRoot(box).render(render(item.node));
} else {
  createRoot(behavior.box).render(
    createElement(Behavior, { node: behavior.node }),
  );
}
