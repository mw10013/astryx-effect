import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

import { FileInput } from "#astryx-effect/FileInput.ts";
import type { Renderers } from "#parity/effect.ts";

import { FileInputCaseProps } from "./cases.ts";

/** A case's file input. */
const CaseFileInput = Html.component({
  name: "CaseFileInput",
  props: FileInputCaseProps,
  model: Schema.Struct({}),
  message: Schema.Literal("Cleared"),
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => {
    const { isMultiple, isDisabled, status, ...props } = h.props;
    const isError = status?.type === "error";
    return FileInput(h, {
      ...props,
      status:
        status === undefined || status.type === "error"
          ? undefined
          : { type: status.type, message: status.message },
      props: { multiple: isMultiple, disabled: isDisabled, invalid: isError },
      error: isError ? status.message : undefined,
      onClear: "Cleared",
    });
  },
});

export const renderers: Renderers = {
  FileInput: (h, node) => CaseFileInput(h, { props: node.props }),
};
