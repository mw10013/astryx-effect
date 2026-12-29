import { ListInput } from "@astryxdesign/core/ListInput";
import { pixel, proportional } from "@astryxdesign/core/Table/utils";
import { TextInput } from "@astryxdesign/core/TextInput";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

// oxlint-disable-next-line no-restricted-imports -- Astryx exports it only from its root, which loads every component and times out test/parity-cases.test.ts on a busy machine
import { createReorderable } from "../../../node_modules/@astryxdesign/core/dist/reorderable/createReorderable.js";
import type { Guest } from "./cases.ts";

const noop = () => undefined;

interface Context {
  readonly item: Guest;
  readonly label: string;
  readonly isLabelHidden: boolean;
  readonly isDisabled: boolean;
}

const input =
  (field: "name" | "email") =>
  ({ item, label, isLabelHidden, isDisabled }: Context) =>
    createElement(loose(TextInput), {
      label,
      isLabelHidden,
      isDisabled,
      value: item[field],
      onChange: noop,
    });

export const renderers: Renderers = {
  ListInput: ({
    props: {
      props,
      isSized,
      itemStatus,
      handlePlacement,
      handleRevealBehavior,
      ...look
    },
  }) =>
    createElement(loose(ListInput), {
      ...look,
      getItemKey: (item: Guest) => item.id,
      createItem: noop,
      onChange: noop,
      getItemStatus: (_item: Guest, index: number) =>
        index === 1 ? itemStatus : undefined,
      columns: [
        {
          key: "name",
          header: "Name",
          width: isSized === true ? pixel(180) : undefined,
          renderInput: input("name"),
        },
        {
          key: "email",
          header: "Email",
          width: isSized === true ? proportional(2) : undefined,
          renderInput: input("email"),
        },
      ],
      isDisabled: props?.disabled,
      reorderable:
        props?.reorderable === true
          ? createReorderable({
              onReorder: noop,
              handle: {
                placement: handlePlacement ?? "end",
                revealBehavior: handleRevealBehavior ?? "adaptive",
              },
            })
          : undefined,
    }),
};
