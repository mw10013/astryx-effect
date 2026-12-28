import type { SyntaxThemeDefinition } from "@astryxdesign/core/theme/syntax";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Kit from "effect/ui/kit/Collapsible";

import { Collapsible } from "#astryx-effect/Collapsible.ts";
import {
  scoped,
  scopeOf,
  ScopeProvider,
  scopeReads,
} from "#astryx-effect/scope.ts";

const syntaxTheme = (name: string) =>
  ({ name }) as unknown as SyntaxThemeDefinition;
const ONE = syntaxTheme("one");
const TWO = syntaxTheme("two");

const nameOf = (h: object) => scopeOf(h).syntaxTheme?.name ?? "none";

const Nested = Html.component({
  name: "Nested",
  model: Schema.Struct({}),
  message: Schema.Never,
  reads: scopeReads,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (own) => {
    const h = scoped(own);
    return h.span.attr("data-nested", nameOf(h)).children(nameOf(h));
  },
});

const ComponentLeavingScope = Html.component({
  name: "ComponentLeavingScope",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    ScopeProvider(h, {
      patch: { mode: "dark" },
      view: (inner) =>
        inner.div
          .attr("data-beyond", nameOf(inner))
          .children(Nested(inner, { key: "beyond" })),
    }),
});

export const runs: Record<string, number> = {};

const LazyRow = <M>(h: Html.H<M>, label: string) => {
  const name = nameOf(h);
  runs[name] = (runs[name] ?? 0) + 1;
  return h.p.attr("data-lazy", name).children(`${label} in ${name}`);
};

export const App = Html.component({
  name: "ScopeApp",
  model: Schema.Struct({
    count: Schema.Number,
    isSwapped: Schema.Boolean,
    open: Schema.Array(Schema.String),
  }),
  message: Schema.TaggedUnion({
    Clicked: {},
    Swapped: {},
    Toggled: { region: Schema.String, open: Schema.Boolean },
  }),
}).make({
  init: () => ({ count: 0, isSwapped: false, open: [] }),
  update: ($, message) => {
    const { model } = $;
    switch (message._tag) {
      case "Clicked": {
        return { ...model, count: model.count + 1 };
      }
      case "Swapped": {
        return { ...model, isSwapped: !model.isSwapped };
      }
      case "Toggled": {
        const others = model.open.filter((name) => name !== message.region);
        return {
          ...model,
          open: message.open ? [...others, message.region] : others,
        };
      }
    }
  },
  view: (h, model) => {
    const region = (key: string, theme: SyntaxThemeDefinition) =>
      ScopeProvider(h, {
        key,
        patch: { syntaxTheme: theme },
        view: (inner) =>
          inner.section.attr("data-region", key).children(
            inner.span
              .attr("data-ids", key)
              .attr("data-same", String(inner.id("x", key) === h.id("x", key)))
              .id(inner.id("x", key)),
            inner.lazy(LazyRow, "Row"),
            Nested(inner, { key }),
            Kit.Collapsible(inner, {
              key,
              props: { open: model.open.includes(key) },
              onEmit: ({ open }) => ({
                _tag: "Toggled" as const,
                region: key,
                open,
              }),
              view: (parts) =>
                inner.div(
                  parts.trigger(inner.button).children(`Kit ${nameOf(inner)}`),
                  parts.panel(
                    inner.p.attr("data-panel", nameOf(inner)).children("Open"),
                  ),
                ),
            }),
            Collapsible(inner, {
              key: `port-${key}`,
              props: { open: true },
              trigger: "Port",
              children: Nested(inner, { key: `in-port-${key}` }),
            }),
            inner.button
              .attr("data-press", key)
              .on("click", { _tag: "Clicked" })
              .children("Press"),
          ),
      });
    return h.main(
      h.output(String(model.count)),
      h.button.id("swap").on("click", { _tag: "Swapped" }).children("Swap"),
      h.lazy(LazyRow, "Row"),
      region("a", model.isSwapped ? TWO : ONE),
      region("b", TWO),
      ScopeProvider(h, {
        key: "outer",
        patch: { syntaxTheme: ONE },
        view: (outer) =>
          ScopeProvider(outer, {
            key: "inner",
            patch: { syntaxTheme: TWO },
            view: (inner) =>
              inner.div
                .attr("data-inner", nameOf(inner))
                .children(Nested(inner, { key: "inner" })),
          }),
      }),
      ScopeProvider(h, {
        key: "beyond",
        patch: { syntaxTheme: ONE },
        view: (inner) => ComponentLeavingScope(inner, {}),
      }),
    );
  },
});
