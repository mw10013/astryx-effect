/**
 * The parity cases: each draws one component with real Astryx (`astryx.ts`)
 * and with the port (`effect.ts`), and `scripts/parity.ts` compares the two
 * screenshots. Both pages read this one table, so their cases cannot drift.
 *
 * A component's parity lives in its folder, `components/<Name>/`: its node
 * kinds and cases in `cases.ts`, and how each page draws those kinds in
 * `astryx.ts` and `effect.ts`. What several components share is in
 * `shared/`. The value lists come from Astryx's own style modules where it
 * exports them, so a value Astryx adds gets a case.
 */

import type { CaseState, ExpectedDiff, PointerState } from "./wire.ts";
export type {
  CaseState,
  ExpectedDiff,
  PointerState,
  PseudoState,
} from "./wire.ts";

export type Child = string | Node;

/**
 * Every node kind, by its `component`: what a case's tree is made of. Each
 * `components/<Name>/cases.ts` adds its own kinds with a module augmentation,
 * so no shared file lists them:
 *
 *   declare module "#parity/cases.ts" {
 *     interface NodeRegistry {
 *       readonly Button: { readonly props: ButtonProps; readonly children: readonly [] };
 *     }
 *   }
 *
 * `children` is `readonly []` for a leaf, `readonly Child[]` for a container,
 * or the component's own child kind (a `TabList`'s `Tab`s).
 */
// oxlint-disable-next-line typescript/no-empty-interface, typescript/no-empty-object-type -- each component's cases.ts fills it by augmentation
export interface NodeRegistry {}

/** The node of one registered kind. */
export interface NodeOf<K extends keyof NodeRegistry> {
  readonly component: K;
  readonly props: NodeRegistry[K]["props"];
  readonly children: NodeRegistry[K]["children"];
}

export type Node = {
  readonly [K in keyof NodeRegistry]: NodeOf<K>;
}[keyof NodeRegistry];

export interface Case {
  /** Names the case's screenshot, so keep it stable. */
  readonly id: string;
  /** The width of the box the case draws in, in pixels. */
  readonly width: number;
  /**
   * The width of the viewport both pages load at, in pixels, for a component
   * that reads a media query, such as `AppShell`'s phone drawer. Without it,
   * 1280.
   */
  readonly viewport?: number | undefined;
  readonly node: Node;
  readonly state?: CaseState | PointerState | undefined;
  readonly expectedDiff?: ExpectedDiff | undefined;
  /** Neither side draws anything, as for a button that is hidden. */
  readonly drawsNothing?: true | undefined;
}

/** The component folder a globbed `./components/<Name>/<file>` path is in. */
export const folderOf = (path: string) => path.split("/").at(-2) ?? path;

/**
 * Merges each component folder's kind table, keyed by its globbed path, into
 * one. Throws when two folders register the same kind, so neither wins
 * silently.
 */
export const mergeKinds = <T extends object>(
  tables: Readonly<Record<string, T | undefined>>,
): T => {
  const merged: Record<string, unknown> = {};
  const owner = new Map<string, string>();
  for (const [path, table] of Object.entries(tables)) {
    for (const [kind, value] of Object.entries(table ?? {})) {
      const first = owner.get(kind);
      if (first !== undefined)
        throw new Error(
          `parity kind "${kind}" is registered by both components/${first} and components/${folderOf(path)}`,
        );
      owner.set(kind, folderOf(path));
      merged[kind] = value;
    }
  }
  return merged as T;
};

/**
 * Joins each folder's cases, keyed by its globbed path. Throws when two cases
 * share an id, since the id names the screenshot.
 */
export const joinCases = (
  tables: Readonly<Record<string, readonly Case[]>>,
): readonly Case[] => {
  const owner = new Map<string, string>();
  return Object.entries(tables).flatMap(([path, cases]) =>
    cases.map((item) => {
      const first = owner.get(item.id);
      if (first !== undefined)
        throw new Error(
          `parity case id "${item.id}" is used by both components/${first} and components/${folderOf(path)}`,
        );
      owner.set(item.id, folderOf(path));
      return item;
    }),
  );
};

const CASE_MODULES = import.meta.glob<{ readonly cases: readonly Case[] }>(
  "./components/*/cases.ts",
  { eager: true },
);

/** Every case: each `components/<Name>/cases.ts`'s `cases`, by folder. */
export const CASES: readonly Case[] = joinCases(
  Object.fromEntries(
    Object.entries(CASE_MODULES).map(([path, { cases }]) => [path, cases]),
  ),
);

/** The folder each case's id comes from. */
export const CASE_FOLDERS: ReadonlyMap<string, string> = new Map(
  Object.entries(CASE_MODULES).flatMap(([path, { cases }]) =>
    cases.map(({ id }) => [id, folderOf(path)] as const),
  ),
);
