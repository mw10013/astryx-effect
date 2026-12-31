import { dracula } from "@astryxdesign/core/theme/syntax";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

import { CheckboxInput } from "#astryx-effect/CheckboxInput.ts";
import { CodeBlock } from "#astryx-effect/CodeBlock.ts";
import { svg } from "#astryx-effect/glyph.ts";
import { Icon } from "#astryx-effect/Icon.ts";
import { indicatorOf } from "#astryx-effect/indicators.ts";
import { RadioList } from "#astryx-effect/RadioList.ts";
import { Selector } from "#astryx-effect/Selector.ts";
import { Spinner } from "#astryx-effect/Spinner.ts";
import { SyntaxTheme, syntaxThemeOf } from "#astryx-effect/SyntaxTheme.ts";
import { Text } from "#astryx-effect/Text.ts";
import {
  defineTheme,
  type Indicator,
  Theme,
  type ThemeMode,
  themeNameOf,
  themeOf,
} from "#astryx-effect/Theme.ts";
import { TreeList } from "#astryx-effect/TreeList.ts";

declare module "@astryxdesign/core/theme" {
  interface CustomTextTypes {
    readonly testHero: true;
  }
}
declare module "@astryxdesign/core/Text" {
  interface TextColorMap {
    readonly testBrand: true;
  }
}
declare module "@astryxdesign/core/Icon" {
  interface IconVariantMap {
    readonly testFilled: true;
  }
}
declare module "@astryxdesign/core/Indicator" {
  interface IndicatorMap {
    readonly "test-star": "singleSelection";
  }
}

const glyph = (d: string) =>
  svg(`<svg viewBox="0 0 10 10"><path d="${d}"/></svg>`);

const mark =
  (name: string): Indicator =>
  (h, { state, size = "md" }) =>
    h.i
      .attr("data-mark", `${name} ${state} ${size}`)
      .children(state === "checked" ? "●" : "○");

export const red = defineTheme({
  name: "test-red",
  tokens: {
    "--color-accent": ["#aa0000", "#ff8888"],
    "--color-text-primary": ["#220000", "#ffeeee"],
  },
  components: {
    text: {
      "type:testHero": { fontSize: "40px" },
      "color:testBrand": { color: "rgb(170, 0, 0)" },
    },
  },
  iconVariants: ["testFilled"],
  icons: {
    close: glyph("M1 1"),
    check: ({ size, variant }) =>
      glyph(
        variant === "testFilled" ? "M9 9" : size === "lg" ? "M8 8" : "M7 7",
      ),
    info: () => null,
  },
  indicators: {
    checkbox: mark("checkbox"),
    radio: mark("radio"),
    check: mark("check"),
    spinner: mark("spinner"),
    "tree-disclosure": mark("tree"),
    "test-star": mark("star"),
  },
});

export const blue = defineTheme({
  name: "test-blue",
  tokens: { "--color-accent": ["#0000aa", "#8888ff"] },
});

const Message = UiSchema.TaggedEnum({
  Toggled: { checked: Schema.Boolean },
  Picked: { value: Schema.String },
  SetMode: { mode: Schema.Literals(["system", "light", "dark"]) },
  SwappedTheme: {},
});

const values = <M>(h: Html.H<M>, id: string) => {
  const theme = themeOf(h);
  return h.output
    .id(id)
    .children(
      [
        themeNameOf(h) ?? "none",
        theme.name,
        theme.mode,
        theme.token("--color-accent"),
      ].join(" "),
    );
};

export const App = Html.component({
  name: "ThemeApp",
  model: Schema.Struct({
    checked: Schema.Boolean,
    picked: Schema.String,
    mode: Schema.Literals(["system", "light", "dark"]),
    isSwapped: Schema.Boolean,
  }),
  message: Message,
}).make({
  init: () => ({
    checked: false,
    picked: "a",
    mode: "system" as const,
    isSwapped: false,
  }),
  update: ($, message) =>
    Message.match(message, {
      Toggled: ({ checked }) => ({ ...$.model, checked }),
      Picked: ({ value }) => ({ ...$.model, picked: value }),
      SetMode: ({ mode }) => ({ ...$.model, mode }),
      SwappedTheme: () => ({ ...$.model, isSwapped: !$.model.isSwapped }),
    }),
  view: (h, model) => {
    const setMode = (mode: ThemeMode) =>
      h.button
        .id(`mode-${mode}`)
        .on("click", Message.SetMode({ mode }))
        .children(mode);
    return h.main(
      h.div.id("choices").children(
        ...["Upper", "Lower"].map((label) =>
          CheckboxInput(h, {
            key: label,
            label,
            props: { checked: model.picked === label },
            onEmit: () => Message.Picked({ value: label }),
          }),
        ),
      ),
      values(h, "outside"),
      Icon(h, { icon: "close" }).attr("id", "close-outside"),
      setMode("system"),
      setMode("light"),
      setMode("dark"),
      h.button.id("swap").on("click", Message.SwappedTheme()).children("Swap"),
      Theme(h, {
        key: "first",
        theme: model.isSwapped ? blue : red,
        mode: model.mode,
        view: (inner) =>
          inner.section.id("first").children(
            values(inner, "in-first"),
            Icon(inner, { icon: "close" }).attr("id", "close-first"),
            Icon(inner, { icon: "check", size: "lg" }).attr("id", "check-lg"),
            Icon(inner, { icon: "check", variant: "testFilled" }).attr(
              "id",
              "check-filled",
            ),
            Icon(inner, { icon: "info" }).attr("id", "info-first"),
            Text(inner, { type: "testHero", color: "testBrand" })
              .attr("id", "hero")
              .children("Hero"),
            CheckboxInput(inner, {
              label: "Agree",
              props: { checked: model.checked },
              onEmit: ({ checked }) => Message.Toggled({ checked }),
            }),
            RadioList(
              inner,
              {
                key: "radios",
                label: "Letter",
                props: { value: model.picked },
                onEmit: ({ value }) => Message.Picked({ value }),
              },
              [
                { value: "a", label: "A" },
                { value: "b", label: "B" },
              ],
            ),
            Selector(inner, {
              key: "select",
              label: "Choice",
              props: {
                items: [
                  { value: "a", label: "A" },
                  { value: "b", label: "B" },
                ],
                value: model.picked,
              },
              onEmit: (event) =>
                event._tag === "Picked"
                  ? Message.Picked({ value: String(event.value) })
                  : undefined,
            }),
            Spinner(inner, {}),
            TreeList(inner, {
              key: "tree",
              items: [
                {
                  id: "folder",
                  label: "Folder",
                  children: [{ id: "file", label: "File" }],
                },
              ],
            }),
            indicatorOf(inner, "test-star")?.(inner, { state: "checked" }),
            Theme(inner, {
              theme: blue,
              view: (nested) =>
                nested.div(
                  values(nested, "in-nested"),
                  Icon(nested, { icon: "close" }).attr("id", "close-nested"),
                ),
            }),
          ),
      }),
      Theme(h, {
        key: "second",
        theme: blue,
        mode: "dark",
        view: (inner) =>
          SyntaxTheme(inner, {
            theme: dracula,
            view: (code) =>
              code.div(
                values(code, "in-second"),
                code.output
                  .id("syntax")
                  .children(
                    [
                      syntaxThemeOf(code)?.name,
                      syntaxThemeOf(code)?.token("keyword"),
                      syntaxThemeOf(code)?.token("added"),
                      syntaxThemeOf(inner)?.name ?? "none",
                    ].join(" "),
                  ),
                CodeBlock(code, { code: "const a = 1", language: "ts" }).attr(
                  "id",
                  "code-in",
                ),
              ),
          }),
      }),
      CodeBlock(h, {
        code: "const a = 1",
        language: "ts",
        syntaxTheme: dracula,
        container: "section",
      }).attr("id", "code-own"),
    );
  },
});
