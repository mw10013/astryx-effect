import { TransferListSelector } from "@astryxdesign/core/TransferList";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";
import { createReorderable } from "#parity/shared/reorderable.ts";

const noop = () => undefined;

export const renderers: Renderers = {
  TransferListSelector: ({ props: { props, ...look } }) =>
    createElement(loose(TransferListSelector), {
      ...look,
      value: props.value,
      onChange: noop,
      isDisabled: props.disabled,
      // The port's name, by which a state finds its target.
      "aria-label": `${look.label} ${look.triggerLabel ?? `${String(props.value.length)} selected`}`,
      reorderable:
        props.reorderable === true
          ? createReorderable({ onReorder: noop })
          : undefined,
    }),
};
