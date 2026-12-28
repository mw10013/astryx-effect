import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { Button } from "#astryx-effect/Button.ts";
import { MediaTheme } from "#astryx-effect/MediaTheme.ts";

const Mode = Schema.Literals(["auto", "off", "light", "dark"]);
const Message = UiSchema.TaggedEnum({
  SetMode: { mode: Mode },
  SetBackground: { background: Schema.String },
});

export const App = Html.component({
  name: "MediaThemeApp",
  model: Schema.Struct({ mode: Mode, background: Schema.String }),
  message: Message,
}).make({
  init: () => ({ mode: "auto" as const, background: "rgb(20, 20, 20)" }),
  update: ($, message) =>
    Message.match(message, {
      SetMode: ({ mode }) => ({ ...$.model, mode }),
      SetBackground: ({ background }) => ({ ...$.model, background }),
    }),
  view: (h, { mode, background }) =>
    h.main(
      ...Mode.literals.map((name) =>
        h.button
          .id(`mode-${name}`)
          .on("click", Message.SetMode({ mode: name }))
          .children(name),
      ),
      ...[
        "rgb(250, 250, 250)",
        "rgba(0, 0, 0, 0.9)",
        "linear-gradient(red, blue)",
      ].map((value, index) =>
        h.button
          .id(`background-${String(index)}`)
          .on("click", Message.SetBackground({ background: value }))
          .children(value),
      ),
      h.div
        .id("surface")
        .style({ background })
        .children(
          MediaTheme(h, {
            key: "measured",
            mode,
            fallback: "light",
            view: (inner) =>
              Button(inner, { label: "Undo", variant: "ghost" }).attr(
                "id",
                "undo",
              ),
          }),
        ),
    ),
});
