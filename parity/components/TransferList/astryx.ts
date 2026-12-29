import { TransferList } from "@astryxdesign/core/TransferList";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";
import { createReorderable } from "#parity/shared/reorderable.ts";

const noop = () => undefined;

export const renderers: Renderers = {
  TransferList: ({
    props: { props, handlePlacement, handleRevealBehavior, ...look },
  }) =>
    createElement(loose(TransferList), {
      ...look,
      value: props.value,
      onChange: noop,
      isDisabled: props.disabled,
      reorderable:
        props.reorderable === true
          ? createReorderable({
              onReorder: noop,
              handle: {
                placement: handlePlacement ?? "end",
                revealBehavior: handleRevealBehavior ?? "always",
              },
            })
          : undefined,
    }),
};
