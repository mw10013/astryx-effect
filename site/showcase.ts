import type * as Html from "effect/ui/html/Html";
import type * as View from "effect/ui/View";

export interface ShowcaseExample {
  /** Unique within its showcase; the section's anchor. */
  readonly id: string;
  readonly title: string;
  readonly description?: string;
  readonly code: string;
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

export type ShowcasePage = Omit<Showcase, "slug" | "examples"> & {
  readonly examples: readonly (Omit<ShowcaseExample, "code" | "render"> & {
    readonly file: string;
  })[];
};

const pages = import.meta.glob<{ readonly showcase: ShowcasePage }>(
  "./showcase/*/index.ts",
  { eager: true },
);
const examples = import.meta.glob<
  Readonly<Record<string, <M>(h: Html.H<M>, props: object) => View.Input<M>>>
>("./showcase/*/examples/*.ts", { eager: true });
const sources = import.meta.glob<string>("./showcase/*/examples/*.ts", {
  eager: true,
  query: "?raw",
  import: "default",
});

/** Every page, by name: each `showcase/<slug>/index.ts`. */
export const SHOWCASES: readonly Showcase[] = Object.entries(pages)
  .map(([path, { showcase }]) => ({
    ...showcase,
    slug: path.split("/").at(-2) ?? path,
    examples: showcase.examples.map(({ file, ...example }) => {
      const at = path.replace("index.ts", `examples/${file}.ts`);
      const draw = examples[at]?.[file];
      const code = sources[at];
      if (draw === undefined || code === undefined)
        throw new Error(`No example ${at}`);
      return { ...example, code, render: <M>(h: Html.H<M>) => draw(h, {}) };
    }),
  }))
  .toSorted((a, b) => a.name.localeCompare(b.name));

export const findShowcase = (slug: string) =>
  SHOWCASES.find((showcase) => showcase.slug === slug);
