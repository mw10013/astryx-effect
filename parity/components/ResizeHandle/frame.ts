/** The boxes both hosts draw a parity case's handle between. */
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

export const frame = stylex.create({
  row: { display: "flex", height: 160 },
  column: { flexDirection: "column" },
  pane: {
    position: "relative",
    flexShrink: 0,
    backgroundColor: colorVars["--color-background-muted"],
  },
  width: (size: number) => ({ width: size }),
  height: (size: number) => ({ height: size }),
  rest: { flexGrow: 1 },
  layout: { height: 160 },
});
