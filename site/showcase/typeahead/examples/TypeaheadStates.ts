import { Typeahead } from "astryx-effect/Typeahead.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";

const PEOPLE = [
  { value: "ada", label: "Ada Lovelace" },
  { value: "grace", label: "Grace Hopper" },
];

export const TypeaheadStates = Html.component({
  name: "TypeaheadStates",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    VStack(h, { gap: 4, width: 280 }).children(
      Typeahead(h, {
        key: "status",
        label: "Reviewer",
        status: { type: "warning", message: "Grace is out this week" },
        props: { items: PEOPLE, value: "grace" },
      }),
      Typeahead(h, {
        key: "empty",
        label: "Owner",
        emptySearchText: "Nobody by that name",
        props: { items: PEOPLE, value: null, placeholder: "Type a name..." },
      }),
      Typeahead(h, {
        key: "read-only",
        label: "Author",
        props: { items: PEOPLE, value: "ada", readOnly: true },
      }),
      Typeahead(h, {
        key: "disabled",
        label: "Approver",
        description: "Only an admin can change it",
        props: { items: PEOPLE, value: "ada", disabled: true },
      }),
    ),
});
