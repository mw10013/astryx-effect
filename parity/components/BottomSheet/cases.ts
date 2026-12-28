import type { BottomSheetProps as PortBottomSheetProps } from "#astryx-effect/BottomSheet.ts";
import type { Case, Node } from "#parity/cases.ts";

/** An open sheet, in the top layer, which the script screenshots across the viewport. */
export interface BottomSheetProps {
  /** Always `true`: a sheet draws in the top layer, alone on its page. */
  readonly isModal: true;
  readonly sheet: Pick<PortBottomSheetProps<never>, "height" | "padding">;
  /** `false` draws no scrim: the kit's `modal: false`. */
  readonly hasScrim?: boolean | undefined;
  readonly body: readonly string[];
}

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly BottomSheet: {
      readonly props: BottomSheetProps;
      readonly children: readonly [];
    };
  }
}

const sheet = (props: Partial<BottomSheetProps> = {}): Node => ({
  component: "BottomSheet",
  props: {
    isModal: true,
    sheet: { height: "hug" },
    body: ["Grace Hopper, Admin on Compilers. Joined in 1944."],
    ...props,
  },
  children: [],
});

const LONG = Array.from(
  { length: 60 },
  (_, index) => `Row ${String(index + 1)}`,
);

// Each case is an open sheet, drawn alone on its page.
export const cases: readonly Case[] = [
  { id: "bottom-sheet-default", width: 400, node: sheet({ sheet: {} }) },
  ...(["hug", "capped", "tall", 240, "50vh"] as const).map((height) => ({
    id: `bottom-sheet-height-${String(height)}`,
    width: 400,
    node: sheet({ sheet: { height } }),
  })),
  {
    id: "bottom-sheet-hug-overflow",
    width: 400,
    node: sheet({ body: LONG }),
  },
  ...([0, 2, 4, 6, 10] as const).map((padding) => ({
    id: `bottom-sheet-padding-${String(padding)}`,
    width: 400,
    node: sheet({ sheet: { height: "hug", padding } }),
  })),
  {
    id: "bottom-sheet-no-scrim",
    width: 400,
    node: sheet({ hasScrim: false }),
  },
  {
    id: "bottom-sheet-phone",
    width: 360,
    viewport: 360,
    node: sheet(),
  },
];
