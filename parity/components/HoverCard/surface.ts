import * as stylex from "@stylexjs/stylex";

const styles = stylex.create({
  surface: {
    outlineColor: "currentColor",
    outlineStyle: "solid",
    outlineWidth: 2,
  },
});

export const CUSTOM_SURFACE = {
  className: stylex.props(styles.surface).className,
  style: { width: "240px" },
};
