/**
 * What a provider, such as `Theme`, sets for the part of a page it holds: the
 * `h` it hands its content carries the scope, where Astryx uses React context.
 */

import type { CalendarSystem } from "@astryxdesign/core/i18n";
import type { SyntaxThemeDefinition } from "@astryxdesign/core/theme/syntax";
import * as Predicate from "effect/Predicate";
import * as Schema from "effect/Schema";
import * as SchemaGetter from "effect/SchemaGetter";
import * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

import type { ThemeDefinition } from "./themeDefinition.ts";

/** What is set around a view. Two equal scopes are the same object. */
export interface Scope {
  /** The nearest `Theme`'s theme, if any. */
  readonly theme: ThemeDefinition | undefined;
  /** The nearest `Theme`'s `mode`. */
  readonly mode: "system" | "light" | "dark";
  /**
   * The side in use. Outside a `Theme` it is `light`, whatever the page shows.
   */
  readonly scheme: "light" | "dark";
  /** The nearest `SyntaxTheme`'s theme, if any. */
  readonly syntaxTheme: SyntaxThemeDefinition | undefined;
  /** The nearest `LayerProvider`'s `inset`, in pixels, if any. */
  readonly layerInset: EdgePixels | undefined;
  readonly locale: string | undefined;
  readonly direction: "ltr" | "rtl" | undefined;
  readonly calendar: CalendarSystem | undefined;
}

export const EdgePixels = Schema.Struct({
  top: Schema.Number,
  right: Schema.Number,
  bottom: Schema.Number,
  left: Schema.Number,
});
export type EdgePixels = typeof EdgePixels.Type;

const DEFAULT_SCOPE: Scope = {
  theme: undefined,
  mode: "system",
  scheme: "light",
  syntaxTheme: undefined,
  layerInset: undefined,
  locale: undefined,
  direction: undefined,
  calendar: undefined,
};

const FIELDS = [
  "theme",
  "mode",
  "scheme",
  "syntaxTheme",
  "layerInset",
  "locale",
  "direction",
  "calendar",
] as const satisfies readonly (keyof Scope)[];

class NextScopes {
  private readonly byObject = new WeakMap<object, Map<keyof Scope, Scope>>();
  private readonly byValue = new Map<unknown, Map<keyof Scope, Scope>>();

  get(from: Scope, field: keyof Scope, value: Scope[keyof Scope]): Scope {
    const isObject = Predicate.isObject(value);
    const known = isObject ? this.byObject.get(value) : this.byValue.get(value);
    const byField = known ?? new Map<keyof Scope, Scope>();
    if (known === undefined) {
      if (isObject) this.byObject.set(value, byField);
      else this.byValue.set(value, byField);
    }
    const next = byField.get(field) ?? { ...from, [field]: value };
    byField.set(field, next);
    return next;
  }
}

const nextScopes = new WeakMap<Scope, NextScopes>();

/** `from` with `patch` over it: the same object for the same values. */
export const mergeScope = (from: Scope, patch: Partial<Scope>): Scope => {
  const merged = { ...from, ...patch };
  let scope = DEFAULT_SCOPE;
  for (const field of FIELDS) {
    if (merged[field] === scope[field]) continue;
    const known = nextScopes.get(scope) ?? new NextScopes();
    nextScopes.set(scope, known);
    scope = known.get(scope, field, merged[field]);
  }
  return scope;
};

interface Derived {
  readonly scope: Scope;
  readonly runtimeHelper: object;
}

const derived = new WeakMap<object, Derived>();

/** What is set around the view that was given `h`. */
export const scopeOf = (h: object): Scope =>
  derived.get(h)?.scope ?? DEFAULT_SCOPE;

type LazyView = (h: unknown, ...args: readonly unknown[]) => unknown;
type Lazy = (
  this: unknown,
  view: LazyView,
  ...args: readonly unknown[]
) => unknown;

const lazyViews = new WeakMap<Scope, WeakMap<LazyView, LazyView>>();

/**
 * `h.lazy` finds a kept node by function and arguments, not by `h`, so each
 * scope needs a function of its own.
 */
const lazyViewIn = (scope: Scope, view: LazyView): LazyView => {
  const views = lazyViews.get(scope) ?? new WeakMap<LazyView, LazyView>();
  lazyViews.set(scope, views);
  const known = views.get(view) ?? ((h, ...args) => view(h, ...args));
  views.set(view, known);
  return known;
};

/** `h` with `patch` over its scope, and the same in every other way. */
export const withScope = <H extends object>(h: H, patch: Partial<Scope>): H => {
  const from = scopeOf(h);
  const scope = mergeScope(from, patch);
  if (scope === from) return h;
  const runtimeHelper = derived.get(h)?.runtimeHelper ?? h;
  const { lazy } = runtimeHelper as { readonly lazy?: Lazy };
  const helper = Object.create(
    runtimeHelper,
    lazy === undefined
      ? {}
      : {
          lazy: {
            value(this: unknown, view: LazyView, ...args: readonly unknown[]) {
              return lazy.call(this, lazyViewIn(scope, view), ...args);
            },
          },
        },
  ) as H;
  derived.set(helper, { scope, runtimeHelper });
  return helper;
};

const ScopeSchema = Schema.declare(
  (value): value is Scope => Predicate.hasProperty(value, "scheme"),
  {
    expected: "a scope",
    toCodecJson: () =>
      Schema.link<Scope>()(Schema.String, {
        decode: SchemaGetter.forbidden(() => "a scope has no JSON form"),
        encode: SchemaGetter.transform(({ theme, scheme, syntaxTheme }) =>
          [theme?.name ?? "default", scheme, syntaxTheme?.name]
            .filter((part) => part !== undefined)
            .join(" "),
        ),
      }),
  },
);

const ScopeKey = Component.sharedKey({
  name: "AstryxScope",
  schema: ScopeSchema,
});

/** The `reads` of a component whose view draws in the scope around it. */
export const scopeReads = {
  scope: { provider: ScopeKey, optional: true },
} as const;

const PatchSchema = Schema.declare((value): value is Partial<Scope> =>
  Predicate.isObject(value),
);

const HeldScope = Html.component({
  name: "AstryxScope",
  props: Schema.Struct({ patch: PatchSchema }),
  model: Schema.Struct({}),
  message: Schema.Never,
  reads: scopeReads,
  shares: {
    key: ScopeKey,
    value: ({ props, reads }) =>
      mergeScope(reads.scope ?? DEFAULT_SCOPE, props.patch),
    schema: ScopeSchema,
  },
}).make({
  init: () => ({}),
  update: ($) => $.model,
  parts: ({ props, reads }) => ({
    scope: mergeScope(reads.scope ?? DEFAULT_SCOPE, props.patch),
  }),
});

export interface ScopeProviderProps<M, R = never> {
  /** Tells two providers in one view apart. */
  readonly key?: string | undefined;
  readonly patch: Partial<Scope>;
  readonly view: (h: Html.H<M>) => View.Content<M, R>;
}

/**
 * Draws `view` in the scope around it with `patch` over it. It reads that scope
 * itself, so it need not be drawn with `scoped(h)`.
 */
export const ScopeProvider = <M, R = never>(
  h: Html.H<M>,
  { key, patch, view }: ScopeProviderProps<M, R>,
) =>
  HeldScope(h, {
    ...(key === undefined ? {} : { key }),
    props: { patch },
    view: ({ scope }) => view(withScope(h, scope)),
  });

/**
 * The helper of a component that lists `scopeReads`, in the scope around it:
 * `view: (own) => { const h = scoped(own); … }`.
 */
export const scoped = <
  H extends { readonly reads: { readonly scope: Scope | undefined } },
>(
  h: H,
): H => (h.reads.scope === undefined ? h : withScope(h, h.reads.scope));
