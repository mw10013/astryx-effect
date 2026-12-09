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

/**
 * A pseudo-class `scripts/parity.ts` puts on one element of the case before
 * its screenshot, the same on both pages. It forces `hover`, and `active`
 * with `hover` as a mouse press has it, through CDP; `focus-visible` is real keyboard focus, so each side's focus
 * handlers run and `:focus-within` follows, as a keyboard user sees it.
 */
export type PseudoState = "hover" | "focus-visible" | "active";

/**
 * `target` is the accessible name of the control the state lands on, unique
 * in the case, which both sides share whatever their DOM and roles. A focus
 * target is the control Tab reaches.
 */
export interface CaseState {
  readonly pseudo: PseudoState;
  readonly target: string;
  /**
   * The state opens a popover or a modal dialog, which the screenshot waits
   * for.
   */
  readonly opensPopover?: boolean | undefined;
  /** A key pressed on the focused target, such as Enter to open a select. */
  readonly key?: string | undefined;
  /** A right click at the focused target's center, to open a context menu. */
  readonly rightClick?: boolean | undefined;
  /**
   * The accessible name of a control in the popover the state opens, which
   * then takes keyboard focus, as a keyboard user tabs to it.
   */
  readonly focusInside?: string | undefined;
}

/**
 * A real pointer resting in the case's box, `x` and `y` pixels from its top
 * left corner, for a component that reads pointer events, such as a chart's
 * hover, which a forced `:hover` never sends.
 */
export interface PointerState {
  readonly pointer: { readonly x: number; readonly y: number };
  /** The pointer opens a popover, which the screenshot waits for. */
  readonly opensPopover?: boolean | undefined;
}

/**
 * A difference between the two sides that a user can see, on every machine,
 * and the port keeps, with its #51 rule: `scripts/parity.ts` reports the case
 * with its reason, and notes it when the two sides match, so a declaration
 * that outlives its difference shows. `isBug` marks one the port should fix.
 */
export interface ExpectedDiff {
  readonly reason: string;
  readonly isBug?: boolean;
}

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
