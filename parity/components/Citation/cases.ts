import type { CitationProps } from "#astryx-effect/Citation.ts";
import type { Case, Node } from "#parity/cases.ts";

type Props = Omit<CitationProps<never>, "source" | "xstyle"> & {
  readonly source: { readonly title?: string; readonly url?: string };
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Citation: {
      readonly props: Props;
      readonly children: readonly [];
    };
  }
}

const citation = (props: Props): Node => ({
  component: "Citation",
  props,
  children: [],
});

export const cases: readonly Case[] = [
  {
    id: "citation-label",
    width: 240,
    node: citation({
      number: 1,
      source: { title: "Release notes", url: "/docs" },
    }),
  },
  {
    id: "citation-number",
    width: 100,
    node: citation({
      number: 12,
      source: { title: "Migration guide" },
      variant: "number",
    }),
  },
  {
    id: "citation-long-label",
    width: 240,
    node: citation({
      number: 1,
      source: { title: "Quarterly deployment and service availability report" },
    }),
  },
];
