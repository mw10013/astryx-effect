// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * What an `InputGroup` member needs from its group, and the styles that join
 * it to its neighbours. Copied from Astryx 0.7.35 `InputGroup/groupStyles.ts`
 * and the group end styles of `privateAttributes/tooltipDescription.stylex.ts`,
 * which Astryx keeps private.
 *
 * Astryx's members read their group from React context. Here `InputGroup`
 * hands its members an `InputGroupMember`, and each input and `Button` take
 * it as `inputGroup`.
 */

import { borderVars, radiusVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

import type { FieldControl } from "./fieldParts.ts";

export type InputGroupSize = "sm" | "md" | "lg";

/** The group, as each member that joins it reads it. */
export interface InputGroupMember {
  /** The group's label, which an input's name starts with. */
  readonly label: string;
  /** The group's size, which a member takes unless it sets its own. */
  readonly size: InputGroupSize;
  /** The group is disabled, and so is each member. */
  readonly isDisabled: boolean;
  /**
   * The group field's `member` part, for an input: it points the input at
   * the group's description and error, and disables it with the group.
   */
  readonly member: FieldControl["member"];
  /** The id of the group's warning or success message, when it draws one. */
  readonly describedBy: string | undefined;
}

/**
 * The marker every member sets on the element that carries its group
 * styles. The group's edge rules name members by it.
 */
export const INPUT_GROUP_ITEM = "data-astryx-input-group-item";

const MEMBER = `[${INPUT_GROUP_ITEM}]`;
const DIRECT_ADDON = `:where(.astryx-input-group > ${MEMBER})`;
// The siblings that are not members: layer pieces and a tooltip's hidden
// description.
const ANY_MEMBER =
  ":not([popover]):not(template):not(dialog):not([data-astryx-tooltip-description])";
const IS_LAST_MEMBER = `:nth-last-child(1 of ${ANY_MEMBER})`;
const GROUP_CHILD_FOLLOWED = `:where(.astryx-input-group > *):not(${IS_LAST_MEMBER})`;

// Copied from Astryx 0.7.35 `InputGroup/groupStyles.ts` and
// `privateAttributes/tooltipDescription.stylex.ts`: each style with its
// trailing edge.
export const inputGroupMemberStyles = stylex.create({
  buttonAddon: {
    borderStartStartRadius: {
      default: null,
      [`${DIRECT_ADDON}:not(:first-child)`]: 0,
    },
    borderEndStartRadius: {
      default: null,
      [`${DIRECT_ADDON}:not(:first-child)`]: 0,
    },
    borderStartEndRadius: {
      default: null,
      [GROUP_CHILD_FOLLOWED]: 0,
    },
    borderEndEndRadius: {
      default: null,
      [GROUP_CHILD_FOLLOWED]: 0,
    },
    height: {
      default: null,
      [DIRECT_ADDON]: "100%",
    },
    // Keeps the keyboard ring above the neighbour at the shared edge.
    zIndex: {
      default: null,
      [`${DIRECT_ADDON}:focus-visible`]: 2,
    },
  },
  inGroup: {
    flex: 1,
    minWidth: 0,
    height: "100%",
    marginInlineStart: {
      default: `calc(-1 * ${borderVars["--border-width"]})`,
      ":first-child": 0,
    },
    borderStartStartRadius: {
      default: 0,
      ":first-child": radiusVars["--radius-element"],
    },
    borderEndStartRadius: {
      default: 0,
      ":first-child": radiusVars["--radius-element"],
    },
    borderStartEndRadius: {
      default: 0,
      [IS_LAST_MEMBER]: radiusVars["--radius-element"],
    },
    borderEndEndRadius: {
      default: 0,
      [IS_LAST_MEMBER]: radiusVars["--radius-element"],
    },
    // A focused member goes above the input wrapper's own z-index 1, so a
    // neighbour cannot cover its focus ring.
    zIndex: { default: 1, ":focus-within": 2 },
  },
  // Not Astryx's: an input's place in the row, which holds its bordered box
  // and its popup, where Astryx's box is the member and its popup a sibling.
  // It draws no box, so the bordered box is the row's flex item, and takes
  // the edge this place computes.
  input: {
    display: "contents",
  },
  inputBox: {
    flex: 1,
    minWidth: 0,
    height: "100%",
    marginInlineStart: "inherit",
    borderRadius: "inherit",
    zIndex: "inherit",
  },
});
