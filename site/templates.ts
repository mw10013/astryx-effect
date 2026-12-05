import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

/** One of Astryx's page templates, built with this repo's components. */
export interface Template {
  /** The URL segment, Astryx's template id: `login`, `login-card`. */
  readonly slug: string;
  readonly name: string;
  /** One sentence under the title. */
  readonly description: string;
  /** The template's file, verbatim: `import code from "./<Name>.ts?raw"`. */
  readonly code: string;
  /** Draws the page: `(h) => LoginPage(h, {})`. */
  readonly render: <M>(h: Html.H<M>) => View.Input<M>;
}

const modules = import.meta.glob<{ readonly template: Template }>(
  "./templates/*/index.ts",
  { eager: true },
);

/** Every template, by name: each `templates/<slug>/index.ts`. */
export const TEMPLATES: readonly Template[] = Object.values(modules)
  .map(({ template }) => template)
  .toSorted((a, b) => a.name.localeCompare(b.name));

export const findTemplate = (slug: string) =>
  TEMPLATES.find((template) => template.slug === slug);
