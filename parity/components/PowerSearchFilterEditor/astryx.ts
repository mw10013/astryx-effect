import { PowerSearchFilterEditor } from "@astryxdesign/core/PowerSearch";
import { createStaticSource } from "@astryxdesign/core/Typeahead";
import { createElement } from "react";

import type { Renderers } from "#parity/astryx.ts";
import { loose } from "#parity/shared/astryx.ts";

export const renderers: Renderers = {
  PowerSearchFilterEditor: ({ props: { config, ...look } }) =>
    createElement(loose(PowerSearchFilterEditor), {
      ...look,
      config: {
        ...config,
        fields: config.fields.map((field) => ({
          ...field,
          operators: field.operators.map((operator) => ({
            ...operator,
            value:
              "searchSource" in operator.value &&
              operator.value.searchSource !== undefined
                ? {
                    ...operator.value,
                    searchSource: createStaticSource([
                      ...operator.value.searchSource.items,
                    ]),
                  }
                : operator.value,
          })),
        })),
      },
      onSave: () => undefined,
      onCancel: () => undefined,
    }),
};
