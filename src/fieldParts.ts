// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * The field around Astryx's form controls, `TextInput`, `TextArea` and
 * `Selector`, over the kit's `Field`: the label, the description, the message box, and the
 * bordered box's shared looks. Ported from Astryx 0.7.35 `Field/Field.tsx`,
 * `Field/FieldLabel.tsx`, `Field/inputStyles.stylex.ts`,
 * `Field/textEntryTraits.ts` and `FieldStatus/FieldStatus.tsx`, whose
 * styles Astryx keeps private.
 *
 * `Field` points the label at the control, the control at its description
 * and error, and marks an invalid field. An invalid field draws Astryx's
 * error look, and `error` in Astryx's message box: the kit's error, a live
 * `role="alert"`. A `status` message, a warning's or a success's, draws in
 * the same box with `role="status"`, where Astryx speaks each through its
 * own live regions. A disabled field shows its `status` in place of its error.
 *
 * Inside a `horizontal-labels` `FormLayout` the field's parts become the
 * layout's grid cells, the label in the first column and the description,
 * control and message box in the second, as Astryx draws them from
 * `FormLayout`'s context.
 *
 * A field handed its `FormLayout` as `formLayout` follows the layout's
 * `defaultOptionality`: the label marks only the exception, and under
 * `required` the field is required unless it sets `isOptional`.
 *
 * A control handed its `InputGroup` as `inputGroup` draws no field: the
 * group's field is its field, and the control draws only its box.
 *
 * Left out: a click on the wrapper focusing the control.
 */

import {
  borderVars,
  colorVars,
  durationVars,
  easeVars,
  focusVars,
  fontWeightVars,
  radiusVars,
  shadowVars,
  sizeVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import type { SizeValue } from "@astryxdesign/core/utils";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import type * as Types from "effect/Types";
import * as Component from "effect/ui/Component";
import type * as Html from "effect/ui/html/Html";
import * as Field from "effect/ui/kit/Field";
import * as Mount from "effect/ui/Mount";
import * as View from "effect/ui/View";

import { formLayoutMarker } from "./formLayoutMarker.stylex.ts";
import type { Glyph } from "./glyph.ts";
import { Icon } from "./Icon.ts";
import type { IconName } from "./icons.ts";
import { InfoTip } from "./InfoTip.ts";
import {
  INPUT_GROUP_ITEM,
  type InputGroupMember,
  inputGroupMemberStyles,
} from "./inputGroupMember.ts";
import {
  cssSize,
  elementOf,
  type ElementOf,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { reducedMotionTransform } from "./reducedMotion.stylex.ts";
import { Text } from "./Text.ts";
import { cutTextDirection, truncatedTextStyles } from "./textDirection.ts";
import { TruncateTooltip } from "./truncateTooltip.ts";
import { visuallyHiddenStyles } from "./VisuallyHidden.ts";

export type FieldLabelIcon = Glyph | IconName;
interface LabelHelp {
  readonly labelTooltip?: string | undefined;
  readonly labelIcon?: FieldLabelIcon | undefined;
}

export const disabledHelp = <M>(
  h: Html.H<M>,
  name: string,
  instance: string,
  text: string | undefined,
) => {
  if (text === undefined)
    return { attrs: {}, tooltip: undefined, descriptionId: undefined };
  const key = `disabled:${name}:${instance}`;
  const descriptionId = h.id("disabled-reason", key);
  return {
    descriptionId,
    attrs: { id: h.id("disabled-help", key) },
    tooltip: [
      h.span.attr("hidden", "").attr("id", descriptionId).children(text),
      TruncateTooltip(h, { key, props: { side: "top", text } }),
    ],
  };
};

export type FieldStatusType = "error" | "warning" | "success";
/** The status an invalid field leaves to `status`; `props.invalid` is the error. */
export type FieldLookStatusType = Exclude<FieldStatusType, "error">;
/**
 * Where the status message sits. Astryx's `tooltip`, which hides the message
 * behind hover and focus, is left out on purpose: use `attached` or
 * `detached` (#146).
 */
export type FieldStatusVariant = "attached" | "detached";
export type EnterKeyHint =
  | "enter"
  | "done"
  | "go"
  | "next"
  | "previous"
  | "search"
  | "send";
export type InputMode =
  | "none"
  | "text"
  | "tel"
  | "url"
  | "email"
  | "numeric"
  | "decimal"
  | "search";
export type AutoCapitalize =
  | "off"
  | "none"
  | "on"
  | "sentences"
  | "words"
  | "characters";

const COARSE = "@media (pointer: coarse)";
const NOT_DISABLED_HOVER =
  ':hover:not(:focus-within):where(:not(:disabled,[aria-disabled="true"]))';
const EDITOR = "data-astryx-field-editor";
const EDITOR_FOCUSED = ":has([data-astryx-field-editor]:focus)";
const FOCUSED_WITH_NO_EDITOR_INSIDE =
  ":focus-within:not(:has([data-astryx-field-editor]))";
const FOCUS_RING = `inset 0px 0px 0px 2px ${colorVars["--color-accent-muted"]}`;

// An input is a popup's search field, which matches after a mouse click too.
const KEYBOARD_FOCUS = ":has(:focus-visible:not(input))";

// Copied from Astryx 0.7.35 `Field/inputStyles.stylex.ts`.
export const wrapperStyles = stylex.create({
  base: {
    boxSizing: "border-box",
    position: "relative",
    zIndex: 1,
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    paddingBlock: spacingVars["--spacing-1"],
    paddingInline: spacingVars["--spacing-2"],
    borderWidth: borderVars["--border-width"],
    borderStyle: "solid",
    borderColor: {
      default: colorVars["--color-border-control"],
      ":focus-within": {
        default: colorVars["--color-accent"],
        "@media (forced-colors: active)": "Highlight",
      },
    },
    "--_field-radius": radiusVars["--radius-element"],
    borderRadius: "var(--_field-radius)",
    backgroundColor: colorVars["--color-background-surface"],
    transitionProperty: "border-color, box-shadow",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
    boxShadow: {
      default: "none",
      [NOT_DISABLED_HOVER]: {
        "@media (hover: hover)": `inset 0px 0px 0px 2px color-mix(in srgb, ${colorVars["--color-border-control"]} 30%, transparent)`,
      },
      ":focus-within": FOCUS_RING,
    },
    outline: "none",
  },
  // Astryx's `focusOutlineStyles`, whose layer sits below `base`'s `outline`.
  keyboardFocus: {
    outlineWidth: {
      default: "0",
      [KEYBOARD_FOCUS]: focusVars["--focus-outline-width"],
    },
    outlineStyle: {
      default: "none",
      [KEYBOARD_FOCUS]: focusVars["--focus-outline-style"],
    },
    outlineColor: {
      default: null,
      [KEYBOARD_FOCUS]: focusVars["--focus-outline-color"],
    },
    outlineOffset: {
      default: "0",
      [KEYBOARD_FOCUS]: focusVars["--focus-outline-offset"],
    },
  },
  disabled: {
    cursor: "default",
    opacity: 0.5,
    borderColor: colorVars["--color-border-control"],
    boxShadow: "none",
  },
  textField: {
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
      [COARSE]: "0s",
    },
  },
});

// Copied from Astryx 0.7.35 `privateAttributes/focusOwner.stylex.ts`.
const statusBorderStyles = stylex.create({
  warning: {
    borderColor: {
      default: colorVars["--color-border-warning"],
      [EDITOR_FOCUSED]: {
        default: colorVars["--color-border-warning"],
        "@media (forced-colors: active)": "Highlight",
      },
      [FOCUSED_WITH_NO_EDITOR_INSIDE]: {
        default: colorVars["--color-border-warning"],
        "@media (forced-colors: active)": "Highlight",
      },
    },
  },
  error: {
    borderColor: {
      default: colorVars["--color-border-error"],
      [EDITOR_FOCUSED]: {
        default: colorVars["--color-border-error"],
        "@media (forced-colors: active)": "Highlight",
      },
      [FOCUSED_WITH_NO_EDITOR_INSIDE]: {
        default: colorVars["--color-border-error"],
        "@media (forced-colors: active)": "Highlight",
      },
    },
  },
  success: {
    borderColor: {
      default: colorVars["--color-border-success"],
      [EDITOR_FOCUSED]: {
        default: colorVars["--color-border-success"],
        "@media (forced-colors: active)": "Highlight",
      },
      [FOCUSED_WITH_NO_EDITOR_INSIDE]: {
        default: colorVars["--color-border-success"],
        "@media (forced-colors: active)": "Highlight",
      },
    },
  },
});

// Copied from Astryx 0.7.35 `privateAttributes/focusOwner.stylex.ts`.
const statusHoverShadowStyles = stylex.create({
  warning: {
    boxShadow: {
      default: "none",
      [NOT_DISABLED_HOVER]: {
        "@media (hover: hover)": shadowVars["--shadow-inset-warning"],
      },
      [EDITOR_FOCUSED]: FOCUS_RING,
      [FOCUSED_WITH_NO_EDITOR_INSIDE]: FOCUS_RING,
    },
  },
  error: {
    boxShadow: {
      default: "none",
      [NOT_DISABLED_HOVER]: {
        "@media (hover: hover)": shadowVars["--shadow-inset-error"],
      },
      [EDITOR_FOCUSED]: FOCUS_RING,
      [FOCUSED_WITH_NO_EDITOR_INSIDE]: FOCUS_RING,
    },
  },
  success: {
    boxShadow: {
      default: "none",
      [NOT_DISABLED_HOVER]: {
        "@media (hover: hover)": shadowVars["--shadow-inset-success"],
      },
      [EDITOR_FOCUSED]: FOCUS_RING,
      [FOCUSED_WITH_NO_EDITOR_INSIDE]: FOCUS_RING,
    },
  },
});

// Copied from Astryx 0.7.35 `Field/Field.tsx`.
const fieldStyles = stylex.create({
  container: {
    display: "flex",
    flexDirection: "column",
    isolation: "isolate",
    minWidth: 0,
  },
  containerGap: {
    gap: spacingVars["--spacing-1"],
  },
  inputStatusWrapper: {
    display: "flex",
    flexDirection: "column",
    isolation: "isolate",
    "--_field-status-overlap": {
      default: `calc(${sizeVars["--size-element-md"]} / 2)`,
      ':has(> [data-size="sm"])': `calc(${sizeVars["--size-element-sm"]} / 2)`,
      ':has(> [data-size="lg"])': `calc(${sizeVars["--size-element-lg"]} / 2)`,
    },
  },
  attachedStatusLayer: {
    position: "relative",
    zIndex: -1,
  },
  // Not Astryx's: a field the caller stretches with `containerXstyle`
  // passes the room on to the control; inert in a field of its own height.
  stretch: {
    flexGrow: 1,
    minHeight: 0,
  },
});

// Astryx 0.7.35 `Field/Field.tsx`'s horizontal-labels layout, which Astryx
// draws as its own tree: the label in a padded first cell, and the
// description, control and message box in a column in the second. Here the
// field keeps its tree and its parts take those cells.
const horizontalLabelsStyles = stylex.create({
  field: {
    display: {
      default: "flex",
      [stylex.when.ancestor(
        '[data-direction="horizontal-labels"]',
        formLayoutMarker,
      )]: "contents",
    },
  },
  // Lines the label's text up with the control's.
  label: {
    paddingTop: {
      default: null,
      [stylex.when.ancestor(
        '[data-direction="horizontal-labels"]',
        formLayoutMarker,
      )]:
        `calc(${borderVars["--border-width"]} + ${spacingVars["--spacing-1"]})`,
    },
  },
  labelBesideDescription: {
    gridRow: {
      default: null,
      [stylex.when.ancestor(
        '[data-direction="horizontal-labels"]',
        formLayoutMarker,
      )]: "span 2",
    },
  },
  labelGroup: {
    display: {
      default: "flex",
      [stylex.when.ancestor(
        '[data-direction="horizontal-labels"]',
        formLayoutMarker,
      )]: "contents",
    },
  },
  secondColumn: {
    gridColumn: {
      default: null,
      [stylex.when.ancestor(
        '[data-direction="horizontal-labels"]',
        formLayoutMarker,
      )]: "2",
    },
  },
  // Cancels the layout's row gap, `--spacing-3`, or its `--spacing-4` once it
  // stacks at 480px and below, so the control sits right under the
  // description, as in Astryx's column.
  belowDescription: {
    marginTop: {
      default: null,
      [stylex.when.ancestor(
        '[data-direction="horizontal-labels"]',
        formLayoutMarker,
      )]: {
        default: `calc(-1 * ${spacingVars["--spacing-3"]})`,
        "@media (max-width: 480px)": `calc(-1 * ${spacingVars["--spacing-4"]})`,
      },
    },
  },
  // Holds a detached control and its message box in one cell.
  detached: {
    display: {
      default: "contents",
      [stylex.when.ancestor(
        '[data-direction="horizontal-labels"]',
        formLayoutMarker,
      )]: "flex",
    },
    flexDirection: "column",
  },
});

const ATTACHED_OVERLAP = `var(--_field-status-overlap, ${spacingVars["--spacing-1-5"]})`;

const initialStatuses = new WeakSet<Element>(
  typeof document === "undefined"
    ? []
    : document.querySelectorAll(".astryx-field-status"),
);
let firstFramePassed = false;
if (typeof window !== "undefined") {
  window.requestAnimationFrame(() => {
    firstFramePassed = true;
  });
}

const EnterStatus = Mount.make(
  "AstryxFieldStatus.Enter",
  {},
  (node: HTMLElement) =>
    Effect.sync(() => {
      if (firstFramePassed && !initialStatuses.has(node)) {
        node.dataset.astryxStatusEntering = "";
      }
      return Component.noop;
    }),
);

const statusSlide = stylex.keyframes({
  from: {
    opacity: 0,
    translate: `0 calc(-1 * ${spacingVars["--spacing-2"]})`,
  },
  to: { opacity: 1, translate: "0 0" },
});

// Copied from Astryx 0.7.35 `FieldStatus/FieldStatus.tsx`.
const statusStyles = stylex.create({
  base: {
    outlineWidth: { default: null, "@media (forced-colors: active)": "1px" },
    outlineStyle: { default: null, "@media (forced-colors: active)": "solid" },
    outlineColor: {
      default: null,
      "@media (forced-colors: active)": "CanvasText",
    },
    outlineOffset: { default: null, "@media (forced-colors: active)": "-1px" },
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    overflowWrap: "anywhere",
    "--_astryx-text-overflow-wrap": "anywhere",
    animationName: {
      default: null,
      ":is([data-astryx-status-entering])": statusSlide,
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    animationDuration: `calc(${durationVars["--duration-fast-max"]} * ${reducedMotionTransform.factor})`,
    animationTimingFunction: easeVars["--ease-standard"],
  },
  attached: {
    marginTop: `calc(-1 * ${ATTACHED_OVERLAP})`,
    paddingBlockStart: `calc(${ATTACHED_OVERLAP} + ${spacingVars["--spacing-2"]})`,
    paddingBlockEnd: spacingVars["--spacing-2"],
    paddingInline: spacingVars["--spacing-2"],
    borderEndStartRadius: radiusVars["--radius-element"],
    borderEndEndRadius: radiusVars["--radius-element"],
    pointerEvents: "none",
  },
  detached: {
    marginTop: spacingVars["--spacing-1"],
    paddingBlock: spacingVars["--spacing-2"],
    paddingInline: spacingVars["--spacing-2"],
    borderRadius: radiusVars["--radius-element"],
  },
  detachedContent: {
    display: "flex",
    alignItems: "flex-start",
    gap: spacingVars["--spacing-1"],
  },
  detachedIcon: {
    display: "inline-flex",
    alignItems: "center",
    height: `calc(${typeScaleVars["--text-supporting-size"]} * ${typeScaleVars["--text-supporting-leading"]})`,
    flexShrink: 0,
  },
});

// Copied from Astryx 0.7.35 `FieldStatus/FieldStatus.tsx`.
const statusColorStyles = stylex.create({
  warning: {
    backgroundColor: colorVars["--color-warning-muted"],
    color: colorVars["--color-on-warning-muted"],
  },
  error: {
    backgroundColor: colorVars["--color-error-muted"],
    color: colorVars["--color-on-error-muted"],
  },
  success: {
    backgroundColor: colorVars["--color-success-muted"],
    color: colorVars["--color-on-success-muted"],
  },
});

// Copied from Astryx 0.7.35 `Field/FieldLabel.tsx`.
const labelStyles = stylex.create({
  labelGroup: {
    display: "flex",
    flexDirection: "column",
  },
  labelGroupHidden: {
    display: "contents",
  },
  label: {
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-1"],
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-label-size"],
    lineHeight: typeScaleVars["--text-label-leading"],
    fontWeight: fontWeightVars["--font-weight-medium"],
    color: colorVars["--color-text-secondary"],
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
  },
  labelDisabled: {
    color: colorVars["--color-text-disabled"],
    cursor: "default",
  },
  labelRow: {
    display: "inline-flex",
    alignItems: "center",
    verticalAlign: "top",
    gap: spacingVars["--spacing-1"],
  },
  labelRowHidden: {
    display: "contents",
  },
  infoTipHidden: {
    position: { default: "absolute", ":focus-visible": "relative" },
    alignSelf: "flex-start",
    clip: { default: "rect(0, 0, 0, 0)", ":focus-visible": "auto" },
    overflow: { default: "hidden", ":focus-visible": "visible" },
    whiteSpace: "nowrap",
  },
  optionalRequired: {
    fontWeight: fontWeightVars["--font-weight-normal"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    color: colorVars["--color-text-secondary"],
  },
  descriptionTarget: { position: "relative" },
  descriptionLabel: { position: "absolute", inset: 0, cursor: "pointer" },
  description: {
    fontFamily: typographyVars["--font-family-body"],
    fontSize: typeScaleVars["--text-supporting-size"],
    lineHeight: typeScaleVars["--text-supporting-leading"],
    fontWeight: fontWeightVars["--font-weight-normal"],
    color: colorVars["--color-text-secondary"],
  },
});

/**
 * Which state a form's fields take unless one says otherwise, so only the
 * exception carries an "Optional" or "Required" marker.
 */
export type FormOptionality = "optional" | "required";

/** What a `FormLayout` hands the fields it draws. */
export interface FormLayoutDefaults {
  readonly defaultOptionality: FormOptionality | undefined;
}

/**
 * A field's required state and the marker its label draws, against its
 * layout's `defaultOptionality`. Copied from Astryx 0.7.35
 * `hooks/useResolvedRequired.ts`'s `useResolvedOptionality`: a field that
 * restates the default draws no marker, and `isOptional` wins.
 */
export const resolveOptionality = (look: {
  readonly isOptional?: boolean | undefined;
  readonly isRequired?: boolean | undefined;
  readonly formLayout?: FormLayoutDefaults | undefined;
}) => {
  const isOptional = look.isOptional === true;
  const isRequired = look.isRequired === true;
  const defaultOptionality = look.formLayout?.defaultOptionality;
  const showsOptional = isOptional && defaultOptionality !== "optional";
  const showsRequired =
    !showsOptional && isRequired && defaultOptionality !== "required";
  return {
    isRequired:
      !isOptional && (isRequired || defaultOptionality === "required"),
    marker: showsOptional ? "Optional" : showsRequired ? "Required" : null,
  };
};

/** The look props of a text field, with Astryx's names and values. */
export interface FieldLookProps {
  /** Names the control; always drawn, visually hidden when `isLabelHidden`. */
  readonly label: string;
  readonly isLabelHidden?: boolean | undefined;
  /** Drawn between the label and the control, which it describes. */
  readonly description?: string | undefined;
  /** Shows "Optional" after the label; wins over `isRequired`. */
  readonly isOptional?: boolean | undefined;
  /** Shows "Required" after the label and marks the control required. */
  readonly isRequired?: boolean | undefined;
  /**
   * The `FormLayout` the field sits in, which its fields callback hands
   * over. Its `defaultOptionality` decides which marker the label shows and
   * whether a field with neither `isOptional` nor `isRequired` is required.
   */
  readonly formLayout?: FormLayoutDefaults | undefined;
  /**
   * Colors the border of a valid field. A `message` draws below the control,
   * which it describes.
   */
  readonly status?:
    | {
        readonly type: FieldLookStatusType;
        readonly message?: string | undefined;
      }
    | undefined;
  /**
   * `attached`, the default, draws the message box under the control and the
   * status icon in it; `detached` draws the box apart, with its own icon.
   */
  readonly statusVariant?: FieldStatusVariant | undefined;
  /** The whole field's width. Numbers are pixels; strings are used as written. */
  readonly width?: SizeValue | undefined;
  /** StyleX styles for the field: the label, the control and the status. */
  readonly containerXstyle?: stylex.StyleXStyles | undefined;
  /** StyleX styles for the bordered box around the control. */
  readonly controlXstyle?: stylex.StyleXStyles | undefined;
}

/** `hasAutoFocus`, and the touch-keyboard props of Astryx's `Field/textEntryTraits.ts`. */
export interface TextEntryLookProps {
  /** The native `enterkeyhint`. */
  readonly enterKeyHint?: EnterKeyHint | undefined;
  /** The native `inputmode`. */
  readonly inputMode?: InputMode | undefined;
  /** The native `autocapitalize`. */
  readonly autoCapitalize?: AutoCapitalize | undefined;
  /** The native `autocorrect`, `on` or `off`. */
  readonly hasAutoCorrect?: boolean | undefined;
  /** The native `autofocus`; left out, the one on the caller's `element` stays. */
  readonly hasAutoFocus?: boolean | undefined;
}

interface Attributed<B> {
  readonly attr: (name: string, value: string | undefined) => B;
}

export const withTextEntry = <B extends Attributed<B>>(
  element: B,
  props: TextEntryLookProps,
): B => {
  const entry = element
    .attr("enterkeyhint", props.enterKeyHint)
    .attr("inputmode", props.inputMode)
    .attr("autocapitalize", props.autoCapitalize)
    .attr(
      "autocorrect",
      props.hasAutoCorrect === undefined
        ? undefined
        : props.hasAutoCorrect
          ? "on"
          : "off",
    );
  return props.hasAutoFocus === true ? entry.attr("autofocus", "") : entry;
};

type FieldParts = Parameters<Parameters<typeof Field.Field>[1]["view"]>[0];

/** What the field tells the control it draws. */
export interface FieldControl {
  /** The kit's `control` part, for the `<input>` or `<textarea>`. */
  readonly control: FieldParts["control"];
  /** The kit's `member` part, for the trigger of a field with `label`. */
  readonly member: FieldParts["member"];
  readonly status: FieldStatusType | undefined;
  readonly isAttached: boolean;
  readonly isDisabled: boolean;
  /** The kit's `focused`; false in an `InputGroup`, whose field keeps none for each member. */
  readonly isFocused: boolean;
  readonly isRequired: boolean;
  /**
   * The ids that describe the control where the kit doesn't: the message
   * box's, for a warning's or a success's message, then the hidden "Required"
   * of `describesRequired`. Under `describesGroup`, the description's and the
   * error's too.
   */
  readonly describedBy: string | undefined;
  /**
   * In an `InputGroup`, the control's name, the group's label then its own,
   * which no label of its own gives it.
   */
  readonly name?: string | undefined;
  /**
   * In an `InputGroup`, the styles that fit the control's bordered box to
   * its place in the row.
   */
  readonly boxXstyle?: stylex.StyleXStyles | undefined;
}

/** What a group field tells the controls it draws. */
export interface GroupFieldControl extends FieldControl {
  /** The kit's `group` part, around a group field's members. */
  readonly group: FieldParts["group"];
}

const markAsEditor = (part: FieldParts["control"]): FieldParts["control"] =>
  View.wrapPart(
    part,
    <B extends Parameters<typeof part>[0]>(element: B): ReturnType<B["attr"]> =>
      part(element.attr(EDITOR, "") as B),
  );

export const statusBoxStyles = (
  status: FieldStatusType | undefined,
  isOff: boolean,
) =>
  status !== undefined && [
    statusBorderStyles[status],
    !isOff && statusHoverShadowStyles[status],
  ];

export const attachedStatusIcon = <M>(
  h: Html.H<M>,
  status: FieldStatusType | undefined,
  isAttached: boolean,
) =>
  status !== undefined &&
  isAttached &&
  withThemeProps(
    Icon(h, { icon: status, size: "md", color: status }),
    "input-status-icon",
    { size: "md", status },
  );

const overrideId = (id: string | undefined) => (id === undefined ? {} : { id });

/** A field's label, with its description below it when it has one. */
export const fieldLabel = <M>(
  h: Html.H<M>,
  field: FieldParts,
  options: {
    /** The kit part that names the control. */
    readonly element: ElementOf<M, "div"> | ElementOf<M, "label">;
    readonly look: Pick<LabelHelp, "labelTooltip"> &
      Pick<
        FieldLookProps,
        | "label"
        | "isLabelHidden"
        | "description"
        | "isOptional"
        | "isRequired"
        | "formLayout"
      >;
    readonly isDisabled: boolean;
    /** Drawn before the label's text. */
    readonly icon?: View.Input<M> | undefined;
    readonly labelXstyle?: stylex.StyleXStyles | undefined;
    readonly groupXstyle?: stylex.StyleXStyles | undefined;
    readonly descriptionXstyle?: stylex.StyleXStyles | undefined;
    readonly descriptionId?: string | undefined;
    /** Help in an `InfoTip` after the label. */
    readonly labelTooltip?: string | undefined;
  },
) => {
  const { look } = options;
  const isLabelHidden = look.isLabelHidden === true;
  const { marker } = resolveOptionality(look);
  const helpText = options.labelTooltip ?? look.labelTooltip;
  const text = withStyleX(withThemeProps(options.element, "field-label", {}), [
    labelStyles.label,
    helpText === undefined && options.labelXstyle,
    options.isDisabled && labelStyles.labelDisabled,
    isLabelHidden && visuallyHiddenStyles.visuallyHidden,
  ]).children(
    options.icon,
    look.label,
    marker !== null &&
      withStyleX(elementOf(h, "span"), labelStyles.optionalRequired).children(
        h.span.attr("aria-hidden", "true").children(" ∙ "),
        marker,
      ),
  );
  const label =
    helpText === undefined
      ? text
      : withStyleX(elementOf(h, "span"), [
          labelStyles.labelRow,
          options.labelXstyle,
          isLabelHidden && labelStyles.labelRowHidden,
        ]).children(
          text,
          InfoTip(h, {
            content: helpText,
            label: `About ${look.label}`,
            xstyle: isLabelHidden ? labelStyles.infoTipHidden : undefined,
          }),
        );
  if (look.description === undefined) return label;
  const target =
    !options.isDisabled && !isLabelHidden && options.element.tag === "label"
      ? View.build(options.element, []).attrs.for
      : undefined;
  return withStyleX(elementOf(h, "div"), [
    labelStyles.labelGroup,
    options.groupXstyle,
    isLabelHidden && labelStyles.labelGroupHidden,
  ]).children(
    label,
    field
      .description(
        isLabelHidden
          ? withStyleX(elementOf(h, "span"), [
              labelStyles.description,
              options.descriptionXstyle,
              visuallyHiddenStyles.visuallyHidden,
            ])
          : Text(h, {
              type: "supporting",
              xstyle: [
                options.descriptionXstyle,
                target !== undefined && labelStyles.descriptionTarget,
              ],
            }),
      )
      .attrs(overrideId(options.descriptionId))
      .children(
        look.description,
        // A second label with text would also name the control.
        target !== undefined &&
          withStyleX(elementOf(h, "label"), labelStyles.descriptionLabel).attrs(
            { for: target, "aria-hidden": "true" },
          ),
      ),
  );
};

export const statusBox = <M>(
  h: Html.H<M>,
  element: ElementOf<M, "div">,
  look: {
    readonly type: FieldStatusType;
    readonly message: string;
    readonly variant: FieldStatusVariant;
    readonly xstyle?: stylex.StyleXStyles | undefined;
  },
): ElementOf<M, "div"> => {
  const { type, message, variant } = look;
  const text =
    message !== "" && cutTextDirection(message) === "ltr"
      ? withStyleX(elementOf(h, "span"), truncatedTextStyles.pageAlign)
          .attr("dir", "ltr")
          .children(message)
      : message;
  const isAttached = variant === "attached";
  return withStyleX(
    withThemeProps(element, "field-status", { type, variant }).onMount(
      EnterStatus(),
    ),
    [
      statusStyles.base,
      isAttached ? statusStyles.attached : statusStyles.detached,
      statusColorStyles[type],
      look.xstyle,
    ],
  ).children(
    isAttached
      ? text
      : withStyleX(elementOf(h, "span"), statusStyles.detachedContent).children(
          withStyleX(elementOf(h, "span"), statusStyles.detachedIcon).children(
            withThemeProps(
              Icon(h, { icon: type, size: "sm" }),
              "field-status-icon",
              { type },
            ),
          ),
          h.span.children(text),
        ),
  );
};

/**
 * What a field says below its control: the kit's error while it is invalid
 * and enabled, else the caller's `status`. `describedBy` is the id of a
 * `status` message or of an error with an `errorId`, which the kit doesn't
 * point the control at.
 */
export const fieldStatus = <M>(
  h: Html.H<M>,
  field: FieldParts,
  options: {
    /** The id of a `status` message's box. */
    readonly id: string;
    readonly error: string | undefined;
    readonly status: FieldLookProps["status"];
    readonly variant: FieldStatusVariant;
    readonly xstyle?: stylex.StyleXStyles | undefined;
    readonly errorId?: string | undefined;
  },
) => {
  const isError = field.invalid && !field.disabled;
  const status: FieldStatusType | undefined = isError
    ? "error"
    : options.status?.type;
  const message = (isError ? options.error : options.status?.message) ?? "";
  const box =
    status === undefined || message === ""
      ? // Astryx's fallback for an error without a message, so assistive
        // technology hears the error. Not an alert, as Astryx's isn't.
        field
          .error(
            withStyleX(
              elementOf(h, "span"),
              visuallyHiddenStyles.visuallyHidden,
            ),
          )
          ?.attrs(overrideId(options.errorId))
          .attr("role", undefined)
          .children("Invalid value")
      : statusBox(
          h,
          field
            .error(elementOf(h, "div"))
            ?.attrs(overrideId(options.errorId)) ??
            elementOf(h, "div").attr("id", options.id).attr("role", "status"),
          {
            type: status,
            message,
            variant: options.variant,
            xstyle: options.xstyle,
          },
        );
  return {
    status,
    describedBy: isError
      ? options.errorId
      : message === ""
        ? undefined
        : options.id,
    box,
  };
};

/**
 * A labelled field with Astryx's look. Draws the label, the description
 * when there is one, the bordered box that `control` draws, and the message
 * box; the kit's `Field` keeps whether its control has focus, so a view that
 * draws several gives each its own place in the tree.
 *
 * With `label`, the control's own label part, the field takes the kit's
 * `focusWithin` shape for a control whose focus moves into a popup: the root
 * is the `focusWithin` wrapper, and `control` draws its trigger with
 * `member`.
 */
export const TextField = <M, R = never>(
  h: Html.H<M>,
  options: {
    readonly id: string;
    readonly key?: string | undefined;
    readonly look: FieldLookProps & LabelHelp;
    readonly disabledMessage?: string | undefined;
    readonly props: {
      readonly disabled?: boolean | undefined;
      readonly invalid?: boolean | undefined;
    };
    readonly error?: string | undefined;
    /** The control's own label part, in place of the field's `<label>`. */
    readonly label?: ElementOf<M, "div"> | ElementOf<M, "label"> | undefined;
    /**
     * A required control that can't carry `aria-required`, as a button or a
     * slider's thumb, is described by a visually hidden "Required" instead.
     */
    readonly describesRequired?: boolean | undefined;
    /**
     * Leaves `props.disabled` to the control, which then stays focusable; the
     * kit's `Field` would make it natively disabled.
     */
    readonly focusableWhenDisabled?: boolean | undefined;
    /** Help in an `InfoTip` after the label. */
    readonly labelTooltip?: string | undefined;
  } & (
    | {
        /**
         * A group of controls, each drawn with `member` inside `group`,
         * named by the label drawn as the kit's `legend`, as Astryx draws a
         * group label.
         */
        readonly isGroup: true;
        readonly inputID?: string | undefined;
        /**
         * Gives the description and the error ids of the field's own, which
         * `describedBy` then lists, for a group whose members don't take
         * `member` and so are not described by the kit.
         */
        readonly describesGroup?: boolean | undefined;
        readonly control: (field: GroupFieldControl) => View.Input<M, R>;
      }
    | {
        readonly isGroup?: false | undefined;
        /**
         * The `InputGroup` the control sits in. The group's field then draws
         * the label, description and message, and the control draws only its
         * box, pointed at the group's description and message, disabled with
         * the group, named by the group's label and its own, and with no
         * status icon, as Astryx's draws none.
         */
        readonly inputGroup?: InputGroupMember | undefined;
        readonly control: (field: FieldControl) => View.Input<M, R>;
      }
  ),
): View.Child<M, Types.NoInfer<R>> | ElementOf<M, "div", R> => {
  const { look } = options;
  // The control's place in the row holds its box, and its popup when it has
  // one, so it is one member whatever it draws.
  if (options.isGroup !== true && options.inputGroup !== undefined) {
    const { inputGroup } = options;
    const isDisabled = options.props.disabled === true || inputGroup.isDisabled;
    const help = disabledHelp(
      h,
      options.id,
      options.key ?? look.label,
      isDisabled ? options.disabledMessage : undefined,
    );
    return withStyleX(elementOf(h, "div"), [
      inputGroupMemberStyles.inGroup,
      inputGroupMemberStyles.input,
    ])
      .attr(INPUT_GROUP_ITEM, "")
      .attrs(help.attrs)
      .children(
        options.control({
          control: inputGroup.member,
          member: inputGroup.member,
          status:
            options.props.invalid === true && !isDisabled
              ? "error"
              : look.status?.type,
          isAttached: false,
          isDisabled,
          isFocused: false,
          isRequired: resolveOptionality(look).isRequired,
          describedBy:
            [inputGroup.describedBy, help.descriptionId]
              .filter(Boolean)
              .join(" ") || undefined,
          name: `${inputGroup.label} ${look.label}`,
          boxXstyle: inputGroupMemberStyles.inputBox,
        }),
        help.tooltip,
      );
  }
  const isLabelHidden = look.isLabelHidden === true;
  const { isRequired } = resolveOptionality(look);
  const isAttached = look.statusVariant !== "detached";
  const { description } = look;
  const showsDescription = description !== undefined && !isLabelHidden;
  const statusId = h.id(`${options.id}-status`, options.key ?? look.label);
  const requiredId = h.id(`${options.id}-required`, options.key ?? look.label);
  const describesGroup =
    options.isGroup === true && options.describesGroup === true;
  const descriptionId = describesGroup
    ? h.id(`${options.id}-description`, options.key ?? look.label)
    : undefined;
  const describesRequired = options.describesRequired === true && isRequired;
  const staysFocusable =
    options.focusableWhenDisabled === true && options.props.disabled === true;
  return Field.Field(h, {
    key: options.key,
    props: {
      disabled: options.props.disabled === true && !staysFocusable,
      invalid: staysFocusable ? undefined : options.props.invalid,
      described: description !== undefined,
    },
    view: (field) => {
      const isDisabled = field.disabled || staysFocusable;
      const help = disabledHelp(
        h,
        options.id,
        options.key ?? look.label,
        isDisabled ? options.disabledMessage : undefined,
      );
      const { status, describedBy, box } = fieldStatus(h, field, {
        id: statusId,
        error: options.error,
        status: look.status,
        variant: isAttached ? "attached" : "detached",
        xstyle: isAttached ? fieldStyles.attachedStatusLayer : undefined,
        errorId: describesGroup ? statusId : undefined,
      });
      const control = options.control({
        control: markAsEditor(field.control),
        member: markAsEditor(field.member),
        group: field.group,
        status,
        isAttached,
        isDisabled,
        isFocused: field.focused,
        isRequired,
        describedBy:
          [
            description === undefined ? undefined : descriptionId,
            describedBy,
            help.descriptionId,
            describesRequired ? requiredId : undefined,
          ]
            .filter((id) => id !== undefined)
            .join(" ") || undefined,
      });
      const required =
        describesRequired &&
        withStyleX(elementOf(h, "span"), visuallyHiddenStyles.visuallyHidden)
          .attr("id", requiredId)
          .children("Required");
      return withStyleX(
        withThemeProps(
          field.root(
            options.label === undefined ? h.div : field.focusWithin(h.div),
          ),
          "field",
          {},
        ),
        [
          fieldStyles.container,
          horizontalLabelsStyles.field,
          !isLabelHidden && fieldStyles.containerGap,
          look.containerXstyle,
        ],
        { width: cssSize(look.width) },
      )
        .attrs(help.attrs)
        .children(
          fieldLabel(h, field, {
            element:
              options.isGroup === true
                ? options.inputID === undefined
                  ? field.legend(elementOf(h, "div"))
                  : field.legend(h.label).attr("for", options.inputID)
                : (options.label ?? field.label(h.label)),
            look,
            isDisabled,
            labelXstyle: [
              horizontalLabelsStyles.label,
              showsDescription && horizontalLabelsStyles.labelBesideDescription,
            ],
            groupXstyle: horizontalLabelsStyles.labelGroup,
            descriptionXstyle: horizontalLabelsStyles.secondColumn,
            descriptionId,
            labelTooltip: options.labelTooltip,
            icon:
              look.labelIcon !== undefined &&
              Icon(h, { icon: look.labelIcon, size: "sm", color: "inherit" }),
          }),
          withStyleX(elementOf(h, "div"), [
            isAttached
              ? [fieldStyles.inputStatusWrapper, fieldStyles.stretch]
              : horizontalLabelsStyles.detached,
            horizontalLabelsStyles.secondColumn,
            showsDescription && horizontalLabelsStyles.belowDescription,
          ]).children(control, box),
          required,
          help.tooltip,
        );
    },
  });
};
