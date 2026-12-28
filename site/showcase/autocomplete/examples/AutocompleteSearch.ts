import { Autocomplete } from "astryx-effect/Autocomplete.ts";
import { svg } from "astryx-effect/glyph.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import { Search as SearchSvg } from "lucide-static";

const Search = svg(SearchSvg);

const RECENT = [
  "invoices from march",
  "invoices unpaid",
  "refund policy",
  "shipping rates",
].map((query) => ({ value: query, label: query }));

const AutocompleteSearchMessage = UiSchema.TaggedEnum({
  UpdatedQuery: { query: Schema.String },
});

export const AutocompleteSearch = Html.component({
  name: "AutocompleteSearch",
  model: Schema.Struct({ query: Schema.String }),
  message: AutocompleteSearchMessage,
}).make({
  init: () => ({ query: "" }),
  update: ($, { query }) => $.evolve({ query: () => query }),
  view: (h, model) =>
    Autocomplete(h, {
      label: "Search",
      isLabelHidden: true,
      startIcon: Search,
      placeholder: "Search",
      width: 280,
      props: {
        items: RECENT,
        value: model.query,
        mode: "both",
        openOnInputClick: true,
      },
      onEmit: {
        Updated: ({ value }) =>
          AutocompleteSearchMessage.UpdatedQuery({ query: value }),
      },
    }),
});
