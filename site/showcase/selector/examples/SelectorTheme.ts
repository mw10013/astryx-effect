import { Selector } from "astryx-effect/Selector.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Select from "effect/ui/kit/Select";
import * as UiSchema from "effect/ui/UiSchema";

const THEMES = [
  { value: "system", label: "Match system" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

const SelectorThemeMessage = UiSchema.TaggedEnum({
  PickedTheme: { value: Select.SelectValue },
});

export const SelectorTheme = Html.component({
  name: "SelectorTheme",
  model: Schema.Struct({ theme: Select.SelectValue }),
  message: SelectorThemeMessage,
}).make({
  init: () => ({ theme: "system" }),
  update: ($, { value }) => $.evolve({ theme: () => value }),
  view: (h, model) =>
    Selector(h, {
      label: "Theme",
      description: "Applies to every window",
      width: 280,
      props: { items: THEMES, value: model.theme },
      onEmit: {
        Picked: ({ value }) => SelectorThemeMessage.PickedTheme({ value }),
      },
    }),
});
