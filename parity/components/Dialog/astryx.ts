import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { HStack } from "@astryxdesign/core/HStack";
import { Layout, LayoutContent, LayoutFooter } from "@astryxdesign/core/Layout";
import { createElement, type ReactNode, useState } from "react";

import type { Renderers } from "#parity/astryx.ts";
import type { NodeOf } from "#parity/cases.ts";
import { loose, toAstryxButtonProps } from "#parity/shared/astryx.ts";

import type { DialogProps } from "./cases.ts";

const withoutHasClose = <
  T extends { readonly hasClose?: boolean | undefined },
>({
  hasClose: _,
  ...rest
}: T) => rest;

/** A header slot's ghost button, from its label. */
const ghost = (label: string | undefined) =>
  label === undefined
    ? undefined
    : createElement(loose(Button), { label, variant: "ghost", size: "sm" });

const dialog = (
  props: DialogProps,
  isOpen = true,
  onOpenChange: (isOpen: boolean) => void = () => undefined,
): ReactNode => {
  const header =
    props.header === undefined
      ? undefined
      : createElement(loose(DialogHeader), {
          ...withoutHasClose(props.header),
          startContent: ghost(props.header.startContent),
          endContent: ghost(props.header.endContent),
          onOpenChange: props.header.hasClose ? onOpenChange : undefined,
        });
  return createElement(
    loose(Dialog),
    {
      ...props.dialog,
      isInline: props.isModal !== true,
      isOpen,
      onOpenChange,
    },
    props.isWithoutLayout === true
      ? createElement("div", null, header, props.body)
      : createElement(loose(Layout), {
          header,
          content: createElement(loose(LayoutContent), null, props.body),
          footer:
            props.footer === undefined
              ? undefined
              : createElement(
                  loose(LayoutFooter),
                  { hasDivider: props.footer.hasDivider },
                  createElement(
                    loose(HStack),
                    { gap: 2, hAlign: "end" },
                    ...props.footer.buttons.map((button) =>
                      createElement(loose(Button), {
                        ...toAstryxButtonProps(button),
                        key: button.label,
                      }),
                    ),
                  ),
                ),
        }),
  );
};

export const renderers: Renderers = {
  Dialog: (node) => dialog(node.props),
};

/** A button that opens the dialog, with its open state, as the gallery draws it. */
const LiveDialog = ({ node }: { readonly node: NodeOf<"Dialog"> }) => {
  const [isOpen, setOpen] = useState(false);
  return createElement(
    "div",
    null,
    createElement(loose(Button), {
      label: "Open dialog",
      onClick: () => {
        setOpen(true);
      },
    }),
    dialog(node.props, isOpen, setOpen),
  );
};

export const liveRenderers: Renderers = {
  Dialog: (node) => createElement(LiveDialog, { node }),
};
