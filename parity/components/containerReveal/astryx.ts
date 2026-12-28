import { Button } from "@astryxdesign/core/Button";
import { useContainerReveal } from "@astryxdesign/core/hooks";
import { HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import type { NodeOf } from "#parity/cases.ts";
import { loose } from "#parity/shared/astryx.ts";

/** The hook, typed to take a case's options, with optional ones `undefined`. */
const useReveal = useContainerReveal as () => Readonly<
  Record<
    "getContainerProps" | "getContentRevealProps",
    (options: unknown) => object
  >
>;

const RevealRow = ({ container, content }: NodeOf<"RevealRow">["props"]) => {
  const reveal = useReveal();
  return createElement(
    loose(HStack),
    { gap: 2, vAlign: "center", ...reveal.getContainerProps(container) },
    createElement(loose(Text), {}, "Report.pdf"),
    createElement(
      "div",
      reveal.getContentRevealProps(content),
      createElement(Button, { label: "Edit", size: "sm" }),
    ),
    createElement(loose(Text), {}, "2 MB"),
  );
};

export const renderers: Renderers = {
  RevealRow: (node) => createElement(RevealRow, node.props),
};
