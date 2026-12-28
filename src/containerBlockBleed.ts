import * as stylex from "@stylexjs/stylex";

// Copied from Astryx 0.7.35 `Layout/containerBlockBleed.stylex.ts`, which the
// package keeps private; `Table` reads it.
export const containerBlockBleedStyles = stylex.create({
  publish: {
    "--_container-bleed-block-start": {
      default: "0px",
      ":has(> [data-container-corner]:first-child)": {
        default: "var(--container-padding-block-start, 0px)",
        ":has(> * [data-container-corner])": "0px",
      },
    },
    "--_container-bleed-block-end": {
      default: "0px",
      ":has(> [data-container-corner]:last-child)": {
        default: "var(--container-padding-block-end, 0px)",
        ":has(> * [data-container-corner])": "0px",
      },
    },
  },
});
