import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

/** One live example: a component with no props, and its file's source. */
export interface ShowcaseExample {
  /** Unique within its showcase; the section's anchor. */
  readonly id: string;
  readonly title: string;
  readonly description?: string;
  /** The example's file, verbatim: `import code from "./examples/<Name>.ts?raw"`. */
  readonly code: string;
  /** Draws the example: `(h) => ButtonVariants(h, {})`. */
  readonly render: <M>(h: Html.H<M>) => View.Input<M>;
}

/** One component's page. */
export interface Showcase {
  /** The URL segment, kebab-case: `button`, `tab-list`. */
  readonly slug: string;
  /** The component's export in `src/<name>.ts`. */
  readonly name: string;
  /** One sentence under the title. */
  readonly description: string;
  /** The first is the page's hero. */
  readonly examples: readonly ShowcaseExample[];
}

const modules = import.meta.glob<{ readonly showcase: Showcase }>(
  "./showcase/*/index.ts",
  { eager: true },
);

/** Every page, by name: each `showcase/<slug>/index.ts`. */
export const SHOWCASES: readonly Showcase[] = Object.values(modules)
  .map(({ showcase }) => showcase)
  .toSorted((a, b) => a.name.localeCompare(b.name));

export const findShowcase = (slug: string) =>
  SHOWCASES.find((showcase) => showcase.slug === slug);
