import { Badge } from "astryx-effect/Badge.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { CheckboxInput } from "astryx-effect/CheckboxInput.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import { defineTheme, Theme } from "astryx-effect/Theme.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const harbor = defineTheme({
  name: "harbor",
  color: { accent: "#0E7490" },
  radius: { base: 2, multiplier: 1 },
});

const orchard = defineTheme({
  name: "orchard",
  color: { accent: "#BE185D" },
  radius: { base: 8, multiplier: 1 },
  typography: { body: { family: "Georgia", fallbacks: "serif" } },
});

const TOURS = [
  { theme: harbor, title: "Harbor tour", place: "Pier 4", extra: "Life vest" },
  {
    theme: orchard,
    title: "Orchard walk",
    place: "North gate",
    extra: "Picnic basket",
  },
];

const ThemeSideBySideMessage = UiSchema.TaggedEnum({
  Toggled: { name: Schema.String, checked: Schema.Boolean },
});

export const ThemeSideBySide = Html.component({
  name: "ThemeSideBySide",
  model: Schema.Struct({
    extras: Schema.Record(Schema.String, Schema.Boolean),
  }),
  message: ThemeSideBySideMessage,
}).make({
  init: () => ({ extras: { harbor: true, orchard: true } }),
  update: ($, { name, checked }) =>
    $.evolve({ extras: (extras) => ({ ...extras, [name]: checked }) }),
  view: (h, model) =>
    HStack(h, { gap: 4, wrap: "wrap", hAlign: "center" }).children(
      ...TOURS.map(({ theme, title, place, extra }) =>
        Theme(h, {
          key: theme.name,
          theme,
          view: (own) =>
            Card(own, { width: 240 }).children(
              VStack(own, { gap: 3 }).children(
                HStack(own, { gap: 2, vAlign: "center" }).children(
                  Heading(own, { level: 3 }).children(title),
                  Badge(own, { variant: "success", label: "Open" }),
                ),
                Text(own, { type: "supporting" }).children(
                  `Leaves from ${place} on the hour`,
                ),
                CheckboxInput(own, {
                  label: extra,
                  props: { checked: model.extras[theme.name] ?? false },
                  onEmit: {
                    Toggled: ({ checked }) =>
                      ThemeSideBySideMessage.Toggled({
                        name: theme.name,
                        checked,
                      }),
                  },
                }),
                Button(own, { label: "Book", variant: "primary" }),
              ),
            ),
        }),
      ),
    ),
});
