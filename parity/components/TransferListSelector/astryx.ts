import { TransferListSelector } from "@astryxdesign/core/TransferList";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

// oxlint-disable-next-line no-restricted-imports -- Astryx exports it only from its root, which loads every component and times out test/parity-cases.test.ts on a busy machine
import { createReorderable } from "../../../node_modules/@astryxdesign/core/dist/reorderable/createReorderable.js";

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
