import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { Button } from "#astryx-effect/Button.ts";
import { ImageMode } from "#astryx-effect/ImageMode.ts";
import { MediaTheme } from "#astryx-effect/MediaTheme.ts";

const landscape = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="50" fill="white"/><rect y="50" width="100" height="50" fill="red"/></svg>',
)}`;

const Sample = Schema.Literals(["sky", "ground", "sunset", "missing"]);
const PhotoMessage = UiSchema.TaggedEnum({ Choose: { sample: Sample } });
const Photo = Html.component({
  name: "Photo",
  model: Sample,
  message: PhotoMessage,
}).make({
  init: () => "sky" as const,
  update: ($, { sample }) => $.set(sample),
  view: (h, sample) =>
    h.section(
      ...Sample.literals.map((value) =>
        h.button
          .on("click", PhotoMessage.Choose({ sample: value }))
          .children(value),
      ),
      ImageMode(h, {
        props: {
          src: sample === "missing" ? "data:image/png,broken" : landscape,
          region: {
            x: 0,
            y: sample === "sky" ? 0 : 0.5,
            width: 1,
            height: 0.5,
          },
          threshold: sample === "sunset" ? 0.3 : 0.5,
        },
        view: ({ image, mode }) =>
          h.div(
            image(h.img.attr("alt", "Landscape")),
            MediaTheme(h, {
              mode: mode ?? "off",
              view: (own) => own.span("Trail"),
            }),
          ),
      }),
    ),
});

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
      Photo(h, {}),
      ...Mode.literals.map((name) =>
        h.button
          .id(`mode-${name}`)
          .on("click", Message.SetMode({ mode: name }))
          .children(name),
      ),
      ...Object.entries({
        pale: "rgb(250, 250, 250)",
        "translucent-black": "rgba(0, 0, 0, 0.9)",
        image: "linear-gradient(red, blue)",
      }).map(([name, value]) =>
        h.button
          .id(name)
          .on("click", Message.SetBackground({ background: value }))
          .children(name),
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
