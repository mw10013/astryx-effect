/**
 * The scope: what a provider, such as `Theme`, sets for the part of a page it
 * holds, where Astryx uses React context.
 *
 * A view function has no context, but every one takes `h`. So a provider hands
 * its content a helper of its own, and a port reads the scope back from the
 * helper it was given with `scopeOf(h)`. A component has its own `h`, so it
 * lists `scopeReads` as its `reads` and starts its view with `scoped(h)`. An
 * app's own components do the same to draw in the theme around them.
 *
 * Only this module knows how a helper is built.
 */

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
  /** The side `mode` shows: for `system`, `light` until the browser reports it. */
  readonly scheme: "light" | "dark";
  /** The nearest `SyntaxTheme`'s theme, if any. */
  readonly syntaxTheme: SyntaxThemeDefinition | undefined;
}

const DEFAULT_SCOPE: Scope = {
  theme: undefined,
  mode: "system",
  scheme: "light",
  syntaxTheme: undefined,
};

const FIELDS = [
  "theme",
  "mode",
  "scheme",
  "syntaxTheme",
] as const satisfies readonly (keyof Scope)[];

/** The scopes one step from a scope, by the field and value that differ. */
class Steps {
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

const steps = new WeakMap<Scope, Steps>();

/** `from` with `patch` over it: the same object for the same values. */
export const mergeScope = (from: Scope, patch: Partial<Scope>): Scope => {
  let scope = from;
  for (const field of FIELDS) {
    if (!(field in patch) || patch[field] === scope[field]) continue;
    const known = steps.get(scope) ?? new Steps();
    steps.set(scope, known);
    scope = known.get(scope, field, patch[field]);
  }
  return scope;
};

interface Derived {
  readonly scope: Scope;
  /** The runtime's helper, under every scope. */
  readonly base: object;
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
 * `h.lazy` keeps one node per function and arguments, whatever `h` it was
 * called on. A function per scope keeps two regions' nodes apart, and the same
 * function on the next render finds its node again.
 */
const lazyViewIn = (scope: Scope, view: LazyView): LazyView => {
  const views = lazyViews.get(scope) ?? new WeakMap<LazyView, LazyView>();
  lazyViews.set(scope, views);
  const known = views.get(view) ?? ((h, ...args) => view(h, ...args));
  views.set(view, known);
  return known;
};

/**
 * `h` with `patch` over its scope, for a provider to hand its content. It is
 * `h` in every other way: the same ids, elements, children and `h.lazy` store.
 */
export const withScope = <H extends object>(h: H, patch: Partial<Scope>): H => {
  const from = scopeOf(h);
  const scope = mergeScope(from, patch);
  if (scope === from) return h;
  const base = derived.get(h)?.base ?? h;
  const { lazy } = base as { readonly lazy?: Lazy };
  const helper = Object.create(
    base,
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
  derived.set(helper, { scope, base });
  return helper;
};

/** The scope as a component's prop and shared value. The log shows its names. */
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

const HeldScope = Html.component({
  name: "AstryxScope",
  props: Schema.Struct({ scope: ScopeSchema }),
  model: Schema.Struct({}),
  message: Schema.Never,
  shares: {
    key: ScopeKey,
    value: ({ props }) => props.scope,
    schema: ScopeSchema,
  },
}).make({
  init: () => ({}),
  update: ($) => $.model,
  parts: () => ({}),
});

export interface ScopeProviderProps<M, R = never> {
  /** Tells two providers in one view apart. */
  readonly key?: string | undefined;
  readonly patch: Partial<Scope>;
  readonly view: (h: Html.H<M>) => View.Content<M, R>;
}

/** Draws `view` in the scope around it with `patch` over it. */
export const ScopeProvider = <M, R = never>(
  h: Html.H<M>,
  { key, patch, view }: ScopeProviderProps<M, R>,
) => {
  const inner = withScope(h, patch);
  return HeldScope(h, {
    ...(key === undefined ? {} : { key }),
    props: { scope: scopeOf(inner) },
    view: () => view(inner),
  });
};

/** The `reads` of a component whose view draws in the scope around it. */
export const scopeReads = {
  scope: { provider: ScopeKey, optional: true },
} as const;

/**
 * The helper of a component that lists `scopeReads`, in the scope around it:
 * `view: (own) => { const h = scoped(own); … }`.
 */
export const scoped = <
  H extends { readonly reads: { readonly scope: Scope | undefined } },
>(
  h: H,
): H => (h.reads.scope === undefined ? h : withScope(h, h.reads.scope));
