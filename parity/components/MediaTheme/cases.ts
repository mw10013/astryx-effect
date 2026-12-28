import type { MediaThemeMode } from "#astryx-effect/MediaTheme.ts";
import type { Case, Node } from "#parity/cases.ts";
import { hstack, text, W } from "#parity/shared/cases.ts";

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly MediaTheme: {
      readonly props: {
        readonly mode: MediaThemeMode;
        readonly fallback?: "dark" | "light" | undefined;
        /** The surface both sides paint around the component. */
        readonly surface: string;
      };
      readonly children: readonly [Node];
    };
  }
}

const SURFACES = {
  photo: "linear-gradient(120deg, #0f766e, #1e3a8a)",
  dark: "rgb(24, 24, 27)",
  pale: "rgb(244, 244, 245)",
} as const;

const content = hstack(
  { gap: 2, vAlign: "center" },
  text("Harbor at dusk"),
  text("12 photos", { type: "supporting" }),
  {
    component: "Button",
    props: { label: "Share", variant: "secondary" },
    children: [],
  },
);

const on = (
  surface: keyof typeof SURFACES,
  mode: MediaThemeMode,
  fallback?: "dark" | "light",
): Case => ({
  id: ["media-theme", surface, mode, fallback].filter(Boolean).join("-"),
  width: W,
  node: {
    component: "MediaTheme",
    props: { mode, fallback, surface: SURFACES[surface] },
    children: [content],
  },
});

export const cases: readonly Case[] = [
  on("dark", "dark"),
  on("pale", "light"),
  on("dark", "off"),
  on("dark", "auto"),
  on("pale", "auto"),
  on("photo", "auto"),
  on("photo", "auto", "light"),
];
