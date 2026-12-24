// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `FileInput`, its look ported from Astryx 0.7.23
 * `FileInput/FileInput.tsx` and `Field/InputClearButton.tsx`, drawn on the
 * kit's `FileDrop` inside the kit's `Field`.
 *
 * The behavior is the kit's, as `effect/ui/kit/FileDrop` documents it: the
 * picker, the drop target, the drag-over state, and the `accept`,
 * `multiple` and `maxSize` checks, which emit `Picked` and `Rejected`. The
 * caller keeps the files: it passes their names back as `fileNames`, which
 * the field draws joined by commas, as Astryx draws its `value`, and sets
 * `props.invalid` and `error` from a `Rejected`. `onClear` draws the clear
 * button.
 *
 * The trigger is the kit's button, visually hidden as Astryx's is; a click
 * anywhere on the box clicks it (`clickableContainer.ts`), and the label
 * names it.
 *
 * Left out: a disabled trigger keeps no tab stop, since the kit disables the
 * native button; the hidden native `<input type="file">`, since the kit
 * picks through `HtmlFiles.pick` and a form submits no files; the
 * announcements Astryx makes on a pick and while busy; the "Clear" tooltip
 * on the clear button; `statusVariant: 'tooltip'`, which hides the status
 * message behind hover and focus; use `attached` or `detached` (#146).
 * Several files dropped on a single-file field are the kit's `too-many-files`
 * rejection, where Astryx keeps the first; Astryx's own rejection messages
 * are the caller's to word.
 */

import {
  borderVars,
  colorVars,
  durationVars,
  easeVars,
  radiusVars,
  sizeVars,
  spacingVars,
  typeScaleVars,
  typographyVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import type * as Html from "effect/ui/html/Html";
import type * as Field from "effect/ui/kit/Field";
import * as KitFileDrop from "effect/ui/kit/FileDrop";
import * as Mount from "effect/ui/Mount";
import type * as View from "effect/ui/View";

import { Button } from "./Button.ts";
import { ClickableContainer } from "./clickableContainer.ts";
import {
  type FieldLookProps,
  type FieldStatusType,
  type FieldStatusVariant,
  TextField,
} from "./field.ts";
import { FOCUS_OWNER } from "./focusOwner.ts";
import { Icon } from "./Icon.ts";
import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { Spinner } from "./Spinner.ts";
import { visuallyHiddenStyles } from "./VisuallyHidden.ts";

export type FileInputMode = "input" | "dropzone";
export type FileInputStatusType = FieldStatusType;
export type FileInputStatusVariant = FieldStatusVariant;

const COARSE = "@media (pointer: coarse)";
// iOS WebKit alone implements `-webkit-touch-callout`.
const IOS = "@supports (-webkit-touch-callout: none)";
const ENABLED_HOVER = ':hover:where(:not(:disabled,[aria-disabled="true"]))';
const HOVER_RING = `inset 0 0 0 2px color-mix(in srgb, ${colorVars["--color-accent"]} 20%, transparent)`;
const BODY_SIZE = {
  default: typeScaleVars["--text-body-size"],
  [COARSE]: { [IOS]: `max(1rem, ${typeScaleVars["--text-body-size"]})` },
};

// Copied from Astryx 0.7.23 `FileInput/FileInput.tsx`.
const styles = stylex.create({
  dropzone: {
    boxSizing: "border-box",
    position: "relative",
    zIndex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: spacingVars["--spacing-2"],
    paddingBlock: spacingVars["--spacing-6"],
    paddingInline: spacingVars["--spacing-4"],
    borderWidth: borderVars["--border-width"],
    borderStyle: "dashed",
    borderColor: {
      default: colorVars["--color-border-control"],
      ":focus-within": colorVars["--color-accent"],
    },
    borderRadius: radiusVars["--radius-element"],
    backgroundColor: colorVars["--color-background-surface"],
    transitionProperty: "border-color, box-shadow, background-color",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    outline: "none",
  },
  dropzoneHover: {
    boxShadow: {
      default: null,
      [ENABLED_HOVER]: { "@media (hover: hover)": HOVER_RING },
    },
  },
  dropzoneActive: {
    borderColor: colorVars["--color-accent"],
    backgroundColor: colorVars["--color-accent-muted"],
  },
  dropzoneDisabled: {
    cursor: "default",
    opacity: 0.5,
    borderColor: {
      default: colorVars["--color-border-control"],
      ":focus-within": colorVars["--color-accent"],
    },
  },
  compact: {
    boxSizing: "border-box",
    position: "relative",
    zIndex: 1,
    display: "flex",
    alignItems: "center",
    gap: spacingVars["--spacing-2"],
    paddingBlock: {
      default: `max(0px, calc((${sizeVars["--size-element-md"]} - ${typeScaleVars["--text-body-size"]} * ${typeScaleVars["--text-body-leading"]} - 2 * ${borderVars["--border-width"]}) / 2))`,
      [COARSE]: {
        [IOS]: `max(0px, calc((${sizeVars["--size-element-md"]} - max(1rem, ${typeScaleVars["--text-body-size"]}) * ${typeScaleVars["--text-body-leading"]} - 2 * ${borderVars["--border-width"]}) / 2))`,
      },
    },
    paddingInline: spacingVars["--spacing-2"],
    borderWidth: borderVars["--border-width"],
    borderStyle: "solid",
    borderColor: {
      default: colorVars["--color-border-control"],
      ":focus-within": colorVars["--color-accent"],
    },
    borderRadius: radiusVars["--radius-element"],
    backgroundColor: colorVars["--color-background-surface"],
    transitionProperty: "border-color, box-shadow",
    transitionDuration: {
      default: durationVars["--duration-fast"],
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionTimingFunction: easeVars["--ease-standard"],
    boxShadow: {
      default: "none",
      ':hover:not(:focus-within):where(:not(:disabled,[aria-disabled="true"]))':
        { "@media (hover: hover)": HOVER_RING },
    },
    cursor: {
      default: "pointer",
      ':is(:disabled,[aria-disabled="true"])': "default",
    },
    minHeight: sizeVars["--size-element-md"],
    outline: "none",
  },
  compactDisabled: {
    cursor: "default",
    opacity: 0.5,
    borderColor: {
      default: colorVars["--color-border-control"],
      ":focus-within": colorVars["--color-accent"],
    },
  },
  busy: {
    cursor: "default",
    boxShadow: "none",
  },
  placeholderText: {
    fontFamily: typographyVars["--font-family-body"],
    fontSize: BODY_SIZE,
    lineHeight: typeScaleVars["--text-body-leading"],
    color: colorVars["--color-text-secondary"],
    textAlign: "center",
    userSelect: "none",
  },
  fileNameText: {
    fontFamily: typographyVars["--font-family-body"],
    fontSize: BODY_SIZE,
    lineHeight: typeScaleVars["--text-body-leading"],
    color: colorVars["--color-text-primary"],
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    flex: 1,
    minWidth: 0,
  },
  fileNameDropzone: {
    textAlign: "center",
    whiteSpace: "normal",
  },
  fileNameCompact: {
    textAlign: "start",
  },
  placeholderCompact: {
    textAlign: "start",
    flex: 1,
    minWidth: 0,
    overflowWrap: "break-word",
  },
  // Copied from Astryx 0.7.23 `Field/InputClearButton.tsx`, without its
  // pointer-only hit area.
  clearButton: {
    height: "20px",
    flexShrink: 0,
  },
});

// Copied from Astryx 0.7.23 `FileInput/FileInput.tsx`.
const statusBorderStyles = stylex.create({
  warning: { borderColor: colorVars["--color-border-warning"] },
  error: { borderColor: colorVars["--color-border-error"] },
  success: { borderColor: colorVars["--color-border-success"] },
});

/**
 * Gives focus to the trigger after a click on the clear button, whose focus
 * would fall to the page. It listens on the box, since the button has left by
 * the time the click reaches it.
 */
const FocusOnClear = Mount.makeStream(
  "FileInput.FocusOnClear",
  {},
  (trigger: HTMLElement) => {
    const box = trigger.parentElement;
    return box === null
      ? Stream.empty
      : Stream.fromEventListener<MouseEvent>(box, "click").pipe(
          Stream.filter(({ target }) => {
            const button =
              target instanceof Element ? target.closest("button") : null;
            return button !== null && button !== trigger;
          }),
          Stream.tap(() =>
            Effect.sync(() => {
              trigger.focus({ preventScroll: true });
            }),
          ),
          Stream.drain,
        );
  },
);

/** The props that draw the file input, with Astryx's names and values. */
export interface FileInputLookProps extends FieldLookProps {
  /** `input`, a row like a text field, by default; `dropzone`, a tall box. */
  readonly mode?: FileInputMode | undefined;
  /** Shown while no file is chosen; "Choose file" or "Choose files". */
  readonly placeholder?: string | undefined;
  /** Draws a spinner and turns picking off, as an upload runs. */
  readonly isLoading?: boolean | undefined;
}

export interface FileInputBehaviorProps<M> {
  readonly key?: string | undefined;
  /** The kit `FileDrop`'s props, and the `Field`'s `invalid`. */
  readonly props: KitFileDrop.FileDropProps & Pick<Field.FieldProps, "invalid">;
  readonly onEmit?: View.Child.Options<
    KitFileDrop.FileDropProps,
    KitFileDrop.FileDropEvents,
    M
  >["onEmit"];
  /** The message drawn below an invalid field. */
  readonly error?: string | undefined;
  /** The chosen files' names, which the caller keeps from `Picked`. */
  readonly fileNames?: readonly string[] | undefined;
  /** Sent by the clear button, drawn while a file is chosen. */
  readonly onClear?: M | undefined;
}

export type FileInputProps<M> = FileInputLookProps & FileInputBehaviorProps<M>;

export const FileInputOmittedProps = {
  value: {
    rule: "kit-owns-it",
    reason:
      "The caller keeps the `File`s from `Picked` and passes their names as `fileNames`.",
  },
  onChange: {
    rule: "kit-owns-it",
    reason: "`FileDrop`'s `Picked` event, and `onClear`.",
  },
  changeAction: {
    rule: "react-runtime",
    reason:
      "An async handler whose promise drives the pending state; `isLoading` draws it.",
  },
  accept: { rule: "kit-owns-it", reason: "`FileDrop`'s `props.accept`." },
  isMultiple: {
    rule: "kit-owns-it",
    reason: "`FileDrop`'s `props.multiple`.",
  },
  maxSize: { rule: "kit-owns-it", reason: "`FileDrop`'s `props.maxSize`." },
  maxFiles: {
    rule: "out-of-scope",
    reason:
      "The kit has no count limit; the caller's `Picked` handler caps it.",
  },
  isDisabled: {
    rule: "kit-owns-it",
    reason: "`FileDrop`'s and `Field`'s `props.disabled`.",
  },
  disabledMessage: {
    rule: "out-of-scope",
    reason: "A tooltip on the field, which no caller in the app shows.",
  },
  labelTooltip: {
    rule: "out-of-scope",
    reason: "A tooltip beside the label, which no caller in the app shows.",
  },
  containerClassName: {
    rule: "kit-owns-it",
    reason: "`containerXstyle` takes StyleX styles.",
  },
  containerStyle: {
    rule: "kit-owns-it",
    reason: "`containerXstyle` takes StyleX styles.",
  },
  controlClassName: {
    rule: "kit-owns-it",
    reason: "`controlXstyle` takes StyleX styles.",
  },
  controlStyle: {
    rule: "kit-owns-it",
    reason: "`controlXstyle` takes StyleX styles.",
  },
} satisfies OmittedProps;

/**
 * A labelled file picker with Astryx's look: a row, or a dashed drop zone
 * with `mode: "dropzone"`, over the kit's `FileDrop`.
 */
export const FileInput = <M>(h: Html.H<M>, props: FileInputProps<M>) => {
  const mode = props.mode ?? "input";
  const isDropzone = mode === "dropzone";
  const isLoading = props.isLoading === true;
  const names = props.fileNames ?? [];
  const hasFiles = names.length > 0;
  const fileNames = names.join(", ");
  const placeholder =
    props.placeholder ??
    (props.props.multiple === true ? "Choose files" : "Choose file");
  return TextField(h, {
    id: "file-input",
    key: props.key,
    look: {
      ...props,
      statusVariant:
        props.statusVariant ?? (isDropzone ? "detached" : "attached"),
    },
    props: props.props,
    error: props.error,
    describesRequired: true,
    control: ({ control, status, isAttached, isDisabled, describedBy }) =>
      KitFileDrop.FileDrop(h, {
        props: { ...props.props, disabled: isDisabled || isLoading },
        onEmit: props.onEmit,
        view: (fileDrop) => {
          const isSelectionDisabled = fileDrop.disabled;
          const statusIcon =
            status !== undefined &&
            isAttached &&
            withThemeProps(
              Icon(h, { icon: status, size: "md", color: status }),
              "input-status-icon",
              { size: "md", status },
            );
          const uploadIcon = withThemeProps(
            Icon(h, {
              icon: "upload",
              size: isDropzone ? "md" : "sm",
              color: "secondary",
            }),
            "file-input-icon",
            { mode },
          );
          const content = isDropzone
            ? isLoading
              ? [Spinner(h, { size: "md" }).attr("aria-hidden", "true")]
              : hasFiles
                ? [
                    withStyleX(elementOf(h, "div"), [
                      styles.fileNameText,
                      styles.fileNameDropzone,
                    ]).children(fileNames),
                  ]
                : [
                    uploadIcon,
                    withStyleX(
                      elementOf(h, "span"),
                      styles.placeholderText,
                    ).children(
                      fileDrop.dragOver ? "Drop files here" : placeholder,
                    ),
                  ]
            : isLoading
              ? [
                  withStyleX(
                    elementOf(h, "span"),
                    styles.fileNameText,
                  ).children(hasFiles ? fileNames : placeholder),
                  Spinner(h, { size: "sm" }).attr("aria-hidden", "true"),
                ]
              : [
                  uploadIcon,
                  withStyleX(elementOf(h, "span"), [
                    hasFiles ? styles.fileNameText : styles.placeholderText,
                    hasFiles
                      ? styles.fileNameCompact
                      : styles.placeholderCompact,
                  ]).children(hasFiles ? fileNames : placeholder),
                  statusIcon,
                ];
          const clear =
            hasFiles &&
            !isDisabled &&
            !isLoading &&
            props.onClear !== undefined &&
            Button(h, {
              label: `Clear ${props.label}`,
              variant: "ghost",
              size: "sm",
              isIconOnly: true,
              icon: withThemeProps(
                Icon(h, { icon: "close", color: "secondary", size: "sm" }),
                "input-clear-icon",
                {},
              ),
              element: withThemeProps(
                elementOf(h, "button"),
                "input-clear-button",
                {},
              ).on("click", props.onClear),
              xstyle: styles.clearButton,
            });
          const box = fileDrop.root(
            withStyleX(
              withThemeProps(elementOf(h, "div"), "file-input", {
                mode,
                status,
              }),
              [
                isDropzone ? styles.dropzone : styles.compact,
                isDropzone && !isSelectionDisabled && styles.dropzoneHover,
                isDropzone &&
                  !isSelectionDisabled &&
                  fileDrop.dragOver &&
                  styles.dropzoneActive,
                isDropzone && isDisabled && styles.dropzoneDisabled,
                !isDropzone && isDisabled && styles.compactDisabled,
                isLoading && styles.busy,
                status !== undefined && statusBorderStyles[status],
                props.controlXstyle,
              ],
            ),
          );
          return (isSelectionDisabled ? box : box.onMount(ClickableContainer()))
            .attr("aria-busy", isLoading ? "true" : undefined)
            .children(
              fileDrop
                .trigger(
                  control(
                    withStyleX(
                      elementOf(h, "button"),
                      visuallyHiddenStyles.visuallyHidden,
                    ),
                  ),
                )
                // The kit disables the native button, which would drop focus as
                // loading starts. It still ignores the click.
                .disabled(isDisabled)
                .attr(
                  "aria-disabled",
                  isLoading && !isDisabled ? "true" : undefined,
                )
                .onMount(FocusOnClear())
                .attr(FOCUS_OWNER, "")
                .attr(
                  "aria-label",
                  hasFiles ? `${props.label}, ${fileNames}` : undefined,
                )
                .attr("aria-busy", isLoading ? "true" : undefined)
                .attr("aria-describedby", describedBy),
              ...content,
              clear,
            );
        },
      }),
  });
};
