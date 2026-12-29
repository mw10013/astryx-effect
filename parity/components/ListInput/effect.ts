import {
  ListInput,
  type ListInputRenderContext,
  pixel,
  proportional,
} from "#astryx-effect/ListInput.ts";
import { TextInput } from "#astryx-effect/TextInput.ts";
import type { Renderers } from "#parity/effect.ts";

import type { Guest } from "./cases.ts";

export const renderers: Renderers = {
  ListInput: (h, { props: { isSized, itemStatus, ...props } }) => {
    const input =
      (field: "name" | "email") =>
      ({
        item,
        key,
        label,
        isLabelHidden,
        isDisabled,
      }: ListInputRenderContext<Guest>) =>
        TextInput(h, {
          key,
          label,
          isLabelHidden,
          props: { value: item[field], disabled: isDisabled },
        });
    return ListInput(h, {
      ...props,
      getItemKey: (item) => item.id,
      getItemStatus: (_item, index) => (index === 1 ? itemStatus : undefined),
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
    });
  },
};
