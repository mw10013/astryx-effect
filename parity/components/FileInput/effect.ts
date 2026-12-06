import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

import { FileInput } from "#astryx-effect/FileInput.ts";
import type { NodeOf } from "#parity/cases.ts";
import type { Renderers } from "#parity/effect.ts";

/** A case's file input; its props travel as JSON. */
const CaseFileInput = Html.component({
  name: "CaseFileInput",
  props: Schema.Struct({ json: Schema.String }),
  model: Schema.Struct({}),
  message: Schema.Literal("Cleared"),
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => {
    const { isMultiple, isDisabled, status, ...props } = JSON.parse(
      h.props.json,
    ) as NodeOf<"FileInput">["props"];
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
  FileInput: (h, node) =>
    CaseFileInput(h, { props: { json: JSON.stringify(node.props) } }),
};
