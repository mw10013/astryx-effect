import { BottomSheet } from "@astryxdesign/core/BottomSheet";
import { Button } from "@astryxdesign/core/Button";
import { createElement, type ReactNode, useState } from "react";

import type { Renderers } from "#parity/astryx.ts";
import type { NodeOf } from "#parity/cases.ts";
import { loose } from "#parity/shared/astryx.ts";

import type { BottomSheetProps } from "./cases.ts";

const sheet = (
  props: BottomSheetProps,
  isOpen = true,
  onOpenChange: (isOpen: boolean) => void = () => undefined,
): ReactNode =>
  createElement(
    loose(BottomSheet),
    {
      ...props.sheet,
      hasScrim: props.hasScrim,
      label: "Details",
      isOpen,
      onOpenChange,
    },
    ...props.body.map((line) => createElement("div", { key: line }, line)),
  );

export const renderers: Renderers = {
  BottomSheet: (node) => sheet(node.props),
};

/** A button that opens the sheet, with its open state, as the gallery draws it. */
const LiveSheet = ({ node }: { readonly node: NodeOf<"BottomSheet"> }) => {
  const [isOpen, setOpen] = useState(false);
  return createElement(
    "div",
    null,
    createElement(loose(Button), {
      label: "Open sheet",
      onClick: () => {
        setOpen(true);
      },
    }),
    sheet(node.props, isOpen, setOpen),
  );
};

export const liveRenderers: Renderers = {
  BottomSheet: (node) => createElement(LiveSheet, { node }),
};
