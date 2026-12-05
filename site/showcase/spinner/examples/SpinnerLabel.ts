import { Spinner } from "astryx-effect/Spinner.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

export const SpinnerLabel = Html.component({
  name: "SpinnerLabel",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => Spinner(h, { size: "xl", label: "Loading your stash" }),
});
