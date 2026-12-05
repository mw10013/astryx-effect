/**
 * The parity cases: each draws one component with real Astryx (`astryx.ts`)
 * and with the port (`effect.ts`), and `scripts/parity.ts` diffs the two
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
  /** The state opens a popover, which the screenshot waits for. */
  readonly opensPopover?: boolean | undefined;
  /** A key pressed on the focused target, such as Enter to open a select. */
  readonly key?: string | undefined;
  /** A right click at the focused target's center, to open a context menu. */
  readonly rightClick?: boolean | undefined;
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
 * A difference the port keeps for now, with its #51 rule. `scripts/parity.ts`
 * fails when the case stops differing, so a fixed one must drop it, and when
 * it differs by more than `maxPixels`, so a new difference can't hide behind
 * a known one. `isBug` marks one the port should fix.
 */
export interface ExpectedDiff {
  readonly reason: string;
  /** The pixel count the known difference makes. */
  readonly maxPixels: number;
  /**
   * The platforms, as Node's `process.platform` names them, whose Chromium
   * draws the difference; on any other the case must match. Leave it out for
   * a difference every platform draws.
   */
  readonly platforms?: readonly ("darwin" | "linux" | "win32")[] | undefined;
  readonly isBug?: boolean;
}

export interface Case {
  /** Names the case's screenshot, so keep it stable. */
  readonly id: string;
  /** The width of the box the case draws in, in pixels. */
  readonly width: number;
  readonly node: Node;
  readonly state?: CaseState | PointerState | undefined;
  readonly expectedDiff?: ExpectedDiff | undefined;
  /**
   * The case's expected difference on the marker pass, `vp run parity
   * --icons marker`, in place of `expectedDiff`. The marker covers more of
   * its box than a glyph, so a known difference that moves a glyph moves
   * more pixels, and a row drawn a fraction of a pixel apart shows on its
   * edges.
   */
  readonly markerDiff?: ExpectedDiff | undefined;
}

const folderOf = (path: string) => path.split("/").at(-2) ?? path;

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

/** Every case: each `components/<Name>/cases.ts`'s `cases`, by folder. */
export const CASES: readonly Case[] = joinCases(
  Object.fromEntries(
    Object.entries(
      import.meta.glob<{ readonly cases: readonly Case[] }>(
        "./components/*/cases.ts",
        { eager: true },
      ),
    ).map(([path, { cases }]) => [path, cases]),
  ),
);
