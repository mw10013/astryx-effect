// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Copied from Astryx 0.7.19 `privateAttributes/focusOwner.stylex.ts`, which
 * it keeps private: the ring a wrapper draws only while its primary control
 * has keyboard focus. The control carries `FOCUS_OWNER`, empty, as a direct
 * child of the wrapper, or `"group"` on a cell that holds it one level down.
 * The kit draws a required checkbox or switch inside a
 * `<span style="display:contents">`, which draws no box, so a control in one
 * counts as a direct child.
 */

import { focusVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

export const FOCUS_OWNER = "data-astryx-focus-owner";

const OWNER_FOCUSED =
  ':has(> [data-astryx-focus-owner]:focus-visible, > [style="display:contents"] > [data-astryx-focus-owner]:focus-visible, > [data-astryx-focus-owner="group"] > [data-astryx-focus-owner]:focus-visible)';

export const focusOwnerStyles = stylex.create({
  focusWithinOwner: {
    outlineWidth: {
      default: "0",
      [OWNER_FOCUSED]: focusVars["--focus-outline-width"],
    },
    outlineStyle: {
      default: "none",
      [OWNER_FOCUSED]: focusVars["--focus-outline-style"],
    },
    outlineColor: {
      default: null,
      [OWNER_FOCUSED]: focusVars["--focus-outline-color"],
    },
    outlineOffset: {
      default: "0",
      [OWNER_FOCUSED]: focusVars["--focus-outline-offset"],
    },
  },
});
