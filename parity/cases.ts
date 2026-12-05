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
 * A difference the port keeps for now, with its #51 rule. `scripts/parity.ts`
 * fails when the case stops differing, so a fixed one must drop it. `isBug`
 * marks one the port should fix.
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
  readonly node: Node;
  readonly state?: CaseState | undefined;
  readonly expectedDiff?: ExpectedDiff | undefined;
}

/** Every case: each `components/<Name>/cases.ts`'s `cases`, by folder. */
export const CASES: readonly Case[] = Object.values(
  import.meta.glob<{ readonly cases: readonly Case[] }>(
    "./components/*/cases.ts",
    { eager: true },
  ),
).flatMap(({ cases }) => cases);
