import { Button } from "@astryxdesign/core/Button";
import { Toast } from "@astryxdesign/core/Toast";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose, toAstryxButtonProps } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  Toast: (node) =>
    createElement(loose(Toast), {
      ...node.props,
      isAutoHide: false,
      autoHideDuration: 5000,
      onDismiss: () => undefined,
      endContent: node.props.endContent?.map((button) =>
        createElement(loose(Button), {
          ...toAstryxButtonProps(button),
          key: button.label,
        }),
      ),
    }),
};
