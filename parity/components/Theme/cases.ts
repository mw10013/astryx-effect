import type { DefineThemeInput, ThemeMode } from "#astryx-effect/Theme.ts";
import type { Case } from "#parity/cases.ts";
import { W } from "#parity/shared/cases.ts";

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    /** A panel of components that a theme reaches in its three ways. */
    readonly Theme: {
      readonly props: {
        readonly theme: "neutral" | "harbor" | "plain";
        readonly mode?: ThemeMode | undefined;
      };
      readonly children: readonly [];
    };
  }
}

declare module "@astryxdesign/core/theme" {
  interface CustomTextTypes {
    readonly parityBanner: true;
  }
}
declare module "@astryxdesign/core/Text" {
  interface TextColorMap {
    readonly parityTide: true;
  }
}

/** A theme with its own colors, shape, type and component rules. */
export const harbor = {
  name: "parity-harbor",
  color: { accent: "#0E7490" },
  radius: { base: 2, multiplier: 1 },
  tokens: {
    "--color-background-surface": ["#F0FDFA", "#042F2E"],
    "--text-body-size": "1rem",
  },
  components: {
    text: {
      "type:parityBanner": { fontSize: "28px", letterSpacing: "0.04em" },
      "color:parityTide": { color: "#14B8A6" },
    },
    button: { base: { textTransform: "uppercase" } },
  },
} as const satisfies DefineThemeInput;

/** A theme that sets no color keeps the colors around it. */
export const plain = {
  name: "parity-plain",
  radius: { base: 0, multiplier: 1 },
} as const satisfies DefineThemeInput;

const MODES = [
  "system",
  "light",
  "dark",
] as const satisfies readonly ThemeMode[];

export const cases: readonly Case[] = (
  ["neutral", "harbor", "plain"] as const
).flatMap((theme) =>
  MODES.map((mode) => ({
    id: `theme-${theme}-${mode}`,
    width: W,
    node: { component: "Theme" as const, props: { theme, mode }, children: [] },
  })),
);
