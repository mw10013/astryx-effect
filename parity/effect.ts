/** Draws every parity case with the port, in Effect UI. */
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import * as BrowserHost from "effect/ui/html/BrowserHost";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { AppShell } from "#astryx-effect/AppShell.ts";
import { Banner } from "#astryx-effect/Banner.ts";
import { Button } from "#astryx-effect/Button.ts";
import { Card } from "#astryx-effect/Card.ts";
import { Collapsible } from "#astryx-effect/Collapsible.ts";
import { ContextMenu } from "#astryx-effect/ContextMenu.ts";
import { Dialog, DialogHeader } from "#astryx-effect/Dialog.ts";
import {
  DropdownMenu,
  type DropdownMenuOption,
} from "#astryx-effect/DropdownMenu.ts";
import { HStack } from "#astryx-effect/HStack.ts";
import { Icon } from "#astryx-effect/Icon.ts";
import { IconButton } from "#astryx-effect/IconButton.ts";
import { Layout, LayoutContent, LayoutFooter } from "#astryx-effect/Layout.ts";
import { Popover } from "#astryx-effect/Popover.ts";
import { SegmentedControl } from "#astryx-effect/SegmentedControl.ts";
import { Selector } from "#astryx-effect/Selector.ts";
import { Stack } from "#astryx-effect/Stack.ts";
import { TabList } from "#astryx-effect/TabList.ts";
import { Text } from "#astryx-effect/Text.ts";
import { TextArea } from "#astryx-effect/TextArea.ts";
import { TextInput } from "#astryx-effect/TextInput.ts";
import { ToggleButtonGroup } from "#astryx-effect/ToggleButtonGroup.ts";
import { Toolbar } from "#astryx-effect/Toolbar.ts";
import { Tooltip } from "#astryx-effect/Tooltip.ts";
import { TopNavItem } from "#astryx-effect/TopNavItem.ts";
import { VStack } from "#astryx-effect/VStack.ts";

import {
  type Case as CaseItem,
  CASES,
  type Child,
  type ContextMenuProps,
  type DialogProps,
  type DropdownMenuProps,
  type LiveNode,
  liveNode,
  type MenuOption,
  menuRowsOf,
  type Node,
  type NodeOf,
  type NodeRegistry,
  type PopoverProps,
} from "./cases.ts";
import { shellFrame } from "./shell.ts";

// An inline dialog leaves focus where it is, as Astryx's inline dialog does.
const dialog = <M>(
  h: Html.H<M>,
  props: DialogProps,
  isOpen = true,
  closed?: M,
) =>
  Dialog(
    h,
    {
      ...props.dialog,
      props:
        props.isModal === true
          ? { open: isOpen }
          : { open: isOpen, topLayer: false, initialFocus: false },
      onEmit: {
        RequestedOpen: () => undefined,
        RequestedClose: () => closed,
        Settled: () => undefined,
      },
    },
    (parts) =>
      Layout(h, {
        header:
          props.header === undefined
            ? undefined
            : DialogHeader(h, parts, props.header),
        content: LayoutContent(h).children(props.body),
        footer:
          props.footer === undefined
            ? undefined
            : LayoutFooter(
                h,
                { hasDivider: props.footer.hasDivider },
                HStack(h, { gap: 2, hAlign: "end" }).children(
                  props.footer.buttons.map((button) => Button(h, button)),
                ),
              ),
      }),
  );

const PopoverCaseMessage = UiSchema.TaggedEnum({
  OpenChanged: { open: Schema.Boolean },
});

/** Holds the popover's `open`, which Astryx's uncontrolled popover keeps. */
const PopoverCase = Html.component({
  name: "PopoverCase",
  props: Schema.Struct({ popover: Schema.Unknown }),
  model: Schema.Struct({ open: Schema.Boolean }),
  message: PopoverCaseMessage,
}).make({
  init: () => ({ open: false }),
  update: ($, { open }) => $.evolve({ open }),
  view: (h, model) => {
    const { button, ...look } = h.props.popover as PopoverProps;
    return Popover(h, {
      ...look,
      props: { open: model.open },
      onEmit: {
        RequestedOpen: () => PopoverCaseMessage.OpenChanged({ open: true }),
        RequestedClose: () => PopoverCaseMessage.OpenChanged({ open: false }),
        Settled: () => undefined,
      },
      view: (popover) =>
        Button(h, {
          label: button.label,
          variant: button.variant,
          element: popover.trigger({ element: h.button }),
        }),
    });
  },
});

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
 * A case's menu with `open` in its Model, which grants each request, as the
 * app's callers hold theirs. The case's props travel as JSON.
 */
const HeldMenu = Html.component({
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
      const props = JSON.parse(h.props.json) as ContextMenuProps;
      return ContextMenu(h, {
        props: { open: model.open, items: kitItemsOf(props.items) },
        onEmit,
        items: lookOf(props.items),
        size: props.size,
        menuWidth: props.menuWidth,
        children: Button(h, { label: props.area }),
      });
    }
    const props = JSON.parse(h.props.json) as DropdownMenuProps;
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

/**
 * Draws a child: the case's own components draw theirs through it. A node
 * draws as content; a string stays a string.
 */
export interface Render<M> {
  (node: Node): View.Content<M>;
  (child: Child): View.Content<M> | string;
}

/** How each node kind draws with the port. */
export type Renderers = {
  readonly [K in keyof NodeRegistry]?: <M>(
    h: Html.H<M>,
    node: NodeOf<K>,
    render: Render<M>,
  ) => View.Content<M>;
};

type Draw = <M>(h: Html.H<M>, node: Node, render: Render<M>) => View.Content<M>;

/** Every `components/<Name>/effect.ts`'s renderers, by node kind. */
const RENDERERS: Renderers = {};
for (const { renderers } of Object.values(
  import.meta.glob<{ readonly renderers: Renderers }>(
    "./components/*/effect.ts",
    { eager: true },
  ),
))
  Object.assign(RENDERERS, renderers);

const renderChild = <M>(h: Html.H<M>): Render<M> =>
  ((child: Child) =>
    typeof child === "string" ? child : render(h, child)) as Render<M>;

const render = <M>(h: Html.H<M>, node: Node): View.Content<M> => {
  const draw = (RENDERERS as Partial<Record<string, Draw>>)[node.component];
  if (draw !== undefined) return draw(h, node, renderChild(h));
  if (node.component === "DropdownMenu" || node.component === "ContextMenu") {
    return HeldMenu(h, {
      props: { kind: node.component, json: JSON.stringify(node.props) },
    });
  }
  if (node.component === "Toolbar") {
    const { start, center, end, label, ...look } = node.props;
    const all = [...(start ?? []), ...(center ?? []), ...(end ?? [])];
    return Toolbar(h, {
      ...look,
      label,
      props: { items: all.map((value) => ({ value })) },
      ...Object.fromEntries(
        (
          [
            ["startContent", start],
            ["centerContent", center],
            ["endContent", end],
          ] as const
        ).flatMap(([slot, labels]) =>
          labels === undefined
            ? []
            : [
                [
                  slot,
                  (
                    toolbar: Parameters<
                      NonNullable<Parameters<typeof Toolbar>[1]["startContent"]>
                    >[0],
                  ) =>
                    labels.map((value) =>
                      Button(h, {
                        label: value,
                        variant: "secondary",
                        element: toolbar.button({ element: h.button, value }),
                      }),
                    ),
                ],
              ],
        ),
      ),
    });
  }
  if (node.component === "Collapsible") {
    const { trigger, body, isOpen, isDisabled, chevronPosition } = node.props;
    return Collapsible(h, {
      props: { open: isOpen, disabled: isDisabled },
      trigger,
      chevronPosition,
      children: body,
    });
  }
  if (node.component === "SegmentedControl") {
    return SegmentedControl(
      h,
      node.props,
      node.children.map((item) => item.props),
    );
  }
  if (node.component === "Button") return Button(h, node.props);
  if (node.component === "IconButton") return IconButton(h, node.props);
  if (node.component === "TextInput") return TextInput(h, node.props);
  if (node.component === "TextArea") return TextArea(h, node.props);
  if (node.component === "Selector") return Selector(h, node.props);
  if (node.component === "Dialog") return dialog(h, node.props);
  if (node.component === "Tooltip") {
    const { content, side, align, button } = node.props;
    return Tooltip(h, {
      content,
      props: {
        ...(side !== undefined && { side }),
        ...(align !== undefined && { align }),
      },
      view: (tooltip) => Button(h, { ...button, tooltip: tooltip.trigger }),
    });
  }
  if (node.component === "ToggleButtonGroup") {
    const { items, ...props } = node.props;
    return ToggleButtonGroup(h, props, items);
  }
  if (node.component === "Popover") {
    return PopoverCase(h, { props: { popover: node.props } });
  }
  if (node.component === "Icon") return Icon(h, node.props);
  if (node.component === "Banner") {
    const { endContent, ...props } = node.props;
    return Banner(h, {
      ...props,
      endContent: endContent?.map((button) => Button(h, button)),
      children: node.children.map((child) =>
        typeof child === "string" ? child : render(h, child),
      ),
    });
  }
  if (node.component === "TopNavItem") {
    const { icon, ...props } = node.props;
    return TopNavItem(h, {
      ...props,
      icon: icon === undefined ? undefined : Icon(h, { icon, size: "sm" }),
    });
  }
  if (node.component === "AppShell") {
    const { topNav, banner, ...props } = node.props;
    return AppShell(h, {
      ...props,
      topNav: topNav === undefined ? undefined : render(h, topNav),
      banner: banner === undefined ? undefined : render(h, banner),
      xstyle: shellFrame.frame,
      children: node.children.map((child) =>
        typeof child === "string" ? child : render(h, child),
      ),
    });
  }
  if (node.component === "TabList") {
    const { value, ...props } = node.props;
    return TabList(
      h,
      {
        ...props,
        props: { value },
        onEmit: { Selected: () => undefined },
      },
      node.children.map(({ props: { icon, ...tab } }) => ({
        ...tab,
        icon: icon === undefined ? undefined : Icon(h, { icon, size: "sm" }),
      })),
    );
  }
  if (node.component === "Tab") {
    throw new Error("a Tab outside its TabList");
  }
  if (node.component === "SegmentedControlItem") {
    throw new Error("a SegmentedControlItem outside its SegmentedControl");
  }
  const children = node.children.map((child) =>
    typeof child === "string" ? child : render(h, child),
  );
  switch (node.component) {
    case "Card": {
      return Card(h, node.props).children(...children);
    }
    case "Stack": {
      return Stack(h, node.props).children(...children);
    }
    case "HStack": {
      return HStack(h, node.props).children(...children);
    }
    case "VStack": {
      return VStack(h, node.props).children(...children);
    }
    case "Text": {
      return Text(h, node.props).children(...children);
    }
    case "Spinner": {
      throw new Error("drawn by its renderer");
    }
  }
};

const Case = Html.component({
  name: "Case",
  props: Schema.Struct({ id: Schema.String }),
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => {
    const item = CASES.find(({ id }) => id === h.props.id);
    if (item === undefined) throw new Error(`no case ${h.props.id}`);
    return render(h, item.node);
  },
});

const LiveMessage = UiSchema.TaggedEnum({
  OpenChanged: { isOpen: Schema.Boolean },
  ValueChanged: { value: Schema.String },
});

const liveNodeOf = (id: string): LiveNode => {
  const item = CASES.find((candidate) => candidate.id === id);
  const node = item === undefined ? undefined : liveNode(item);
  if (node === undefined) throw new Error(`no live case ${id}`);
  return node;
};

const Live = Html.component({
  name: "Live",
  props: Schema.Struct({ id: Schema.String }),
  model: Schema.Struct({ isOpen: Schema.Boolean, value: Schema.String }),
  message: LiveMessage,
}).make({
  init: ({ props }) => {
    const node = liveNodeOf(props.id);
    return {
      isOpen: false,
      value: node.component === "Dialog" ? "" : (node.props.props.value ?? ""),
    };
  },
  update: ($, message) =>
    LiveMessage.match(message, {
      OpenChanged: ({ isOpen }) => $.evolve({ isOpen }),
      ValueChanged: ({ value }) => $.evolve({ value }),
    }),
  view: (h, model) => {
    const node = liveNodeOf(h.props.id);
    const changed = ({ value }: { readonly value: string }) =>
      LiveMessage.ValueChanged({ value });
    if (node.component === "Dialog") {
      return h.div.children(
        Button(h, {
          label: "Open dialog",
          onPress: LiveMessage.OpenChanged({ isOpen: true }),
        }),
        dialog(
          h,
          node.props,
          model.isOpen,
          LiveMessage.OpenChanged({ isOpen: false }),
        ),
      );
    }
    if (node.component === "TextInput") {
      return TextInput(h, {
        ...node.props,
        props: { ...node.props.props, value: model.value },
        onUpdate: changed,
      });
    }
    if (node.component === "TextArea") {
      return TextArea(h, {
        ...node.props,
        props: { ...node.props.props, value: model.value },
        onUpdate: changed,
      });
    }
    return SegmentedControl(
      h,
      {
        ...node.props,
        props: { ...node.props.props, value: model.value },
        onEmit: { Picked: changed },
      },
      node.children.map((item) => item.props),
    );
  },
});

export const draw = (item: CaseItem, box: HTMLElement) => {
  BrowserHost.mount(Case, { id: item.id }, box, {
    head: false,
    key: item.id,
  }).pipe(Layer.launch, Effect.runFork);
};

export const drawLive = (item: CaseItem, box: HTMLElement) => {
  BrowserHost.mount(Live, { id: item.id }, box, {
    head: false,
    key: item.id,
  }).pipe(Layer.launch, Effect.runFork);
};
