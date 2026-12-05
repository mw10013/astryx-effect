import { svg } from "astryx-effect/glyph.ts";
import { Typeahead } from "astryx-effect/Typeahead.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Combobox from "effect/ui/kit/Combobox";
import * as UiSchema from "effect/ui/UiSchema";
import { Search as SearchSvg } from "lucide-static";

const Search = svg(SearchSvg);

const SETTINGS = [
  { value: "username", label: "Username" },
  { value: "email", label: "Email address" },
  { value: "password", label: "Change password" },
  { value: "export", label: "Data Export Access" },
  { value: "two-factor", label: "Two-Factor Authentication" },
];

const TypeaheadEntriesOnFocusMessage = UiSchema.TaggedEnum({
  PickedSetting: { value: Combobox.ComboboxValue },
});

export const TypeaheadEntriesOnFocus = Html.component({
  name: "TypeaheadEntriesOnFocus",
  model: Schema.Struct({ setting: Combobox.ComboboxValue }),
  message: TypeaheadEntriesOnFocusMessage,
}).make({
  init: () => ({ setting: null }),
  update: ($, { value }) => $.evolve({ setting: () => value }),
  view: (h, model) =>
    Typeahead(h, {
      label: "Search",
      isLabelHidden: true,
      hasEntriesOnFocus: true,
      startIcon: Search,
      width: 280,
      props: {
        items: SETTINGS,
        value: model.setting,
        placeholder: "Search settings...",
      },
      onEmit: {
        Picked: ({ value }) =>
          TypeaheadEntriesOnFocusMessage.PickedSetting({ value }),
      },
    }),
});
