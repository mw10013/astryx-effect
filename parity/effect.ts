/** Draws every parity case with the port, in Effect UI. */
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import * as BrowserHost from "effect/ui/html/BrowserHost";
import * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import { Banner } from "#astryx-effect/Banner.ts";
import { Button } from "#astryx-effect/Button.ts";
import { Card } from "#astryx-effect/Card.ts";
import { Dialog, DialogHeader } from "#astryx-effect/Dialog.ts";
import { HStack } from "#astryx-effect/HStack.ts";
import { Icon } from "#astryx-effect/Icon.ts";
import { IconButton } from "#astryx-effect/IconButton.ts";
import { Layout, LayoutContent, LayoutFooter } from "#astryx-effect/Layout.ts";
import { SegmentedControl } from "#astryx-effect/SegmentedControl.ts";
import { Spinner } from "#astryx-effect/Spinner.ts";
import { Stack } from "#astryx-effect/Stack.ts";
import { Text } from "#astryx-effect/Text.ts";
import { TextInput } from "#astryx-effect/TextInput.ts";
import { TopNavItem } from "#astryx-effect/TopNavItem.ts";
import { VStack } from "#astryx-effect/VStack.ts";

import { boxes } from "./boxes.ts";
import { CASES, type DialogProps, type Node } from "./cases.ts";

const withoutHasClose = <
  T extends { readonly hasClose?: boolean | undefined },
>({
  hasClose: _,
  ...rest
}: T) => rest;

const dialog = <M>(h: Html.H<M>, props: DialogProps) =>
  Dialog(
    h,
    {
      ...props.dialog,
      isInline: props.isModal !== true,
      isOpen: true,
      onOpenChange: () => undefined,
    },
    (parts) =>
      Layout(h, {
        header:
          props.header === undefined
            ? undefined
            : DialogHeader(h, parts, {
                ...withoutHasClose(props.header),
                onOpenChange: props.header.hasClose
                  ? () => undefined
                  : undefined,
              }),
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

const render = <M>(h: Html.H<M>, node: Node): View.Content<M> => {
  if (node.component === "SegmentedControl") {
    return SegmentedControl(
      h,
      { ...node.props, onChange: () => undefined },
      node.children.map((item) => item.props),
    );
  }
  if (node.component === "Button") return Button(h, node.props);
  if (node.component === "IconButton") return IconButton(h, node.props);
  if (node.component === "TextInput") return TextInput(h, node.props);
  if (node.component === "Dialog") return dialog(h, node.props);
  if (node.component === "Spinner") return Spinner(h, node.props);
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

for (const [item, box] of boxes()) {
  BrowserHost.mount(Case, { id: item.id }, box, {
    head: false,
    key: item.id,
  }).pipe(Layer.launch, Effect.runFork);
}
