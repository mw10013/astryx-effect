// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Astryx's `FileInput`: the kit's `FileDrop` inside its `Field`, with the look
 * of Astryx 0.7.35 `FileInput/FileInput.tsx`.
 *
 * The behavior is the kit's, as `effect/ui/kit/FileDrop` and
 * `effect/ui/kit/Field` document it. The drop target and the trigger are one
 * button, stretched over the box, with the clear button beside it.
 *
 * Left out: the "Clear" tooltip on the clear button; `statusVariant: 'tooltip'`, which hides the status message
 * behind hover and focus (#146); Astryx's own rejection messages, which are
 * the caller's to word.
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
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import type * as Field from "effect/ui/kit/Field";
import * as KitFileDrop from "effect/ui/kit/FileDrop";
import * as Mount from "effect/ui/Mount";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";

import { Announcement } from "./Announcement.ts";
import { clearButton } from "./clearButton.ts";
import { makeClearFocus } from "./clearFocus.ts";
import {
  attachedStatusIcon,
  type FieldLookProps,
  type FieldStatusType,
  TextField,
} from "./fieldParts.ts";
import { Icon } from "./Icon.ts";
import {
  elementOf,
  type OmittedProps,
  withStyleX,
  withThemeProps,
} from "./internal.ts";
import { Spinner } from "./Spinner.ts";

export type FileInputMode = "input" | "dropzone";
export type FileInputSize = "sm" | "md" | "lg";
export type FileInputStatusType = FieldStatusType;

const COARSE = "@media (pointer: coarse)";
// iOS WebKit alone implements `-webkit-touch-callout`.
const IOS = "@supports (-webkit-touch-callout: none)";
const ENABLED_HOVER = ':hover:where(:not(:disabled,[aria-disabled="true"]))';
const HOVER_RING = `inset 0 0 0 2px color-mix(in srgb, ${colorVars["--color-accent"]} 20%, transparent)`;
const BODY_SIZE = {
  default: typeScaleVars["--text-body-size"],
  [COARSE]: { [IOS]: `max(1rem, ${typeScaleVars["--text-body-size"]})` },
};

// Copied from Astryx 0.7.35 `FileInput/FileInput.tsx`.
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
  trigger: {
    display: "flex",
    flexDirection: "inherit",
    alignItems: "inherit",
    justifyContent: "inherit",
    gap: "inherit",
    flexGrow: 1,
    minWidth: 0,
    padding: 0,
    borderWidth: 0,
    backgroundColor: "transparent",
    textAlign: "start",
    cursor: "inherit",
    outline: "none",
    "::after": { content: '""', position: "absolute", inset: 0 },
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
});

const rowPadding = (size: string, fontSize: string) =>
  `max(0px, calc((${size} - ${fontSize} * ${typeScaleVars["--text-body-leading"]} - 2 * ${borderVars["--border-width"]}) / 2))`;
const compactSize = (size: string) => ({
  minHeight: size,
  paddingBlock: {
    default: rowPadding(size, typeScaleVars["--text-body-size"]),
    [COARSE]: {
      [IOS]: rowPadding(
        size,
        `max(1rem, ${typeScaleVars["--text-body-size"]})`,
      ),
    },
  },
});

// Copied from Astryx 0.7.35 `FileInput/FileInput.tsx`.
const compactSizeStyles = stylex.create({
  sm: compactSize(sizeVars["--size-element-sm"]),
  md: compactSize(sizeVars["--size-element-md"]),
  lg: compactSize(sizeVars["--size-element-lg"]),
});

// Copied from Astryx 0.7.35 `FileInput/FileInput.tsx`.
const statusBorderStyles = stylex.create({
  warning: { borderColor: colorVars["--color-border-warning"] },
  error: { borderColor: colorVars["--color-border-error"] },
  success: { borderColor: colorVars["--color-border-success"] },
});

/** The props that draw the file input, with Astryx's names and values. */
export interface FileInputLookProps extends FieldLookProps {
  readonly labelTooltip?: string | undefined;
  readonly disabledMessage?: string | undefined;

  /** `input`, a row like a text field, by default; `dropzone`, a tall box. */
  readonly mode?: FileInputMode | undefined;
  /** The row's height in `input` mode, as the other fields'; `md` by default. */
  readonly size?: FileInputSize | undefined;
  /** Shown while no file is chosen; "Choose file" or "Choose files". */
  readonly placeholder?: string | undefined;
  readonly maxFiles?: number | undefined;
  /** Draws a spinner and turns picking off, as an upload runs. */
  readonly isLoading?: boolean | undefined;
}

export interface FileInputBehaviorProps<M> {
  readonly key?: string | undefined;
  /** The kit's picker and field props, plus native form association. */
  readonly props: KitFileDrop.FileDropProps &
    Pick<Field.FieldProps, "invalid"> & {
      readonly name?: string | undefined;
      readonly form?: string | undefined;
    };
  readonly onEmit?: View.Child.Options<
    KitFileDrop.FileDropProps,
    KitFileDrop.FileDropEvents,
    M
  >["onEmit"];
  /** The message drawn below an invalid field. */
  readonly error?: string | undefined;
  /** The chosen files' names, which the caller keeps from `Picked`. */
  readonly fileNames?: readonly string[] | undefined;
  /** The chosen files, submitted under `props.name` in a multipart form. */
  readonly files?: readonly File[] | undefined;
  /** Sent by the clear button, drawn while a file is chosen. */
  readonly onClear?: M | undefined;
}

export type FileInputProps<M> = FileInputLookProps & FileInputBehaviorProps<M>;

export const FileInputOmittedProps = {
  value: {
    rule: "kit-owns-it",
    reason:
      "The caller keeps the `File`s from `Picked` and passes them as `files`.",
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
  isDisabled: {
    rule: "kit-owns-it",
    reason: "`FileDrop`'s and `Field`'s `props.disabled`.",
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

const FileBatch = Html.component({
  name: "AstryxFileBatch",
  props: Schema.Struct({
    ...KitFileDrop.FileDropProps.fields,
    maxFiles: Schema.optional(Schema.Number),
  }),
  model: Schema.Null,
  message: KitFileDrop.FileDropEvents,
  events: KitFileDrop.FileDropEvents,
  restore: false,
}).make({
  init: () => null,
  update: ($, event) => {
    const { maxFiles, multiple } = $.props;
    if (
      event._tag === "Rejected" ||
      !multiple ||
      maxFiles === undefined ||
      event.files.length <= maxFiles
    )
      return $.emit(event);
    const limit = Math.max(0, Math.trunc(maxFiles));
    const rejected = KitFileDrop.FileDropEvents.Rejected({
      reason: "too-many-files",
      files: event.files.slice(limit),
    });
    return limit === 0
      ? $.emit(rejected)
      : $.emit(
          KitFileDrop.FileDropEvents.Picked({
            files: event.files.slice(0, limit),
          }),
          rejected,
        );
  },
  parts: (p) =>
    p.child(KitFileDrop.FileDrop, {
      props: p.props,
      onEmit: (event) => event,
      parts: (parts) => parts,
    }),
});

const FileInputFocus = makeClearFocus("AstryxFileInput");

const FileNoticeMessage = UiSchema.TaggedEnum({
  Changed: { message: Schema.optional(Schema.String) },
});

const FileNotice = Html.component({
  name: "AstryxFileInput.Notice",
  props: Schema.Struct({
    names: Schema.Array(Schema.String),
    loading: Schema.Boolean,
    invalid: Schema.Boolean,
  }),
  model: Schema.Struct({
    message: Schema.optional(Schema.String),
    occasion: Schema.Number,
  }),
  message: FileNoticeMessage,
  restore: false,
}).make({
  init: ({ props }) => ({
    message: props.loading ? "Loading" : undefined,
    occasion: 0,
  }),
  onPropsChange: (props, previous) => {
    const { names, loading, invalid } = props;
    const selectionChanged =
      names.length !== previous.names.length ||
      names.some((name, index) => name !== previous.names[index]);
    if (
      !selectionChanged &&
      loading === previous.loading &&
      invalid === previous.invalid
    )
      return;
    if (invalid) return FileNoticeMessage.Changed({});
    if (selectionChanged && names.length > 0)
      return FileNoticeMessage.Changed({
        message:
          names.length === 1
            ? `1 file selected: ${names[0]}`
            : `${String(names.length)} files selected`,
      });
    return FileNoticeMessage.Changed({
      message: loading && !previous.loading ? "Loading" : undefined,
    });
  },
  update: ($, { message }) => ({ message, occasion: $.model.occasion + 1 }),
  view: (h, model) => Announcement(h, model),
});

export const SubmitFiles = Mount.make(
  "AstryxFileInput.SubmitFiles",
  {
    args: {
      name: Schema.String,
      files: Schema.Array(
        Schema.File.pipe(Schema.overrideToEquivalence(() => Object.is)),
      ),
    },
  },
  (input: HTMLInputElement, args, changes) =>
    Effect.gen(function* () {
      let current = args;
      const appendFiles = (event: Event) => {
        if (
          !(event instanceof FormDataEvent) ||
          event.target !== input.form ||
          input.matches(":disabled")
        )
          return;
        for (const file of current.files)
          event.formData.append(current.name, file);
      };
      const root = input.getRootNode();
      yield* Effect.acquireRelease(
        Effect.sync(() => {
          root.addEventListener("formdata", appendFiles, true);
        }),
        () =>
          Effect.sync(() => {
            root.removeEventListener("formdata", appendFiles, true);
          }),
      );
      yield* Stream.runForEach(changes, (next) =>
        Effect.sync(() => {
          current = next;
        }),
      );
      return Component.noop;
    }).pipe(Effect.scoped),
);

/**
 * A labelled file picker with Astryx's look: a row, or a dashed drop zone
 * with `mode: "dropzone"`, over the kit's `FileDrop`.
 */
export const FileInput = <M>(h: Html.H<M>, props: FileInputProps<M>) => {
  const mode = props.mode ?? "input";
  const isDropzone = mode === "dropzone";
  const size = props.size ?? "md";
  const isLoading = props.isLoading === true;
  const files = props.files ?? [];
  const names = props.fileNames ?? files.map((file) => file.name);
  const hasFiles = names.length > 0;
  const fileNames = names.join(", ");
  const placeholder =
    props.placeholder ??
    (props.props.multiple === true ? "Choose files" : "Choose file");
  return FileInputFocus(h, {
    key: props.key,
    view: (focus) =>
      TextField(h, {
        id: "file-input",
        key: props.key,
        disabledMessage: props.disabledMessage,
        look: {
          ...props,
          statusVariant:
            props.statusVariant ?? (isDropzone ? "detached" : "attached"),
        },
        props: props.props,
        error: props.error,
        describesRequired: true,
        control: ({ control, status, isAttached, isDisabled, describedBy }) =>
          FileBatch(h, {
            props: {
              ...props.props,
              maxFiles: props.maxFiles,
              disabled: isDisabled || isLoading,
            },
            onEmit: props.onEmit,
            view: (fileDrop) => {
              const statusIcon = attachedStatusIcon(h, status, isAttached);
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
                        withStyleX(elementOf(h, "span"), [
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
                clearButton(
                  h,
                  `Clear ${props.label}`,
                  focus
                    .clear(elementOf(h, "button"))
                    .on("click", props.onClear),
                );
              return withStyleX(
                withThemeProps(elementOf(h, "div"), "file-input", {
                  mode,
                  size,
                  status,
                }),
                [
                  isDropzone ? styles.dropzone : styles.compact,
                  !isDropzone && compactSizeStyles[size],
                  isDropzone && !fileDrop.disabled && styles.dropzoneHover,
                  isDropzone && fileDrop.dragOver && styles.dropzoneActive,
                  isDropzone && isDisabled && styles.dropzoneDisabled,
                  !isDropzone && isDisabled && styles.compactDisabled,
                  isLoading && styles.busy,
                  status !== undefined && statusBorderStyles[status],
                  props.controlXstyle,
                ],
              ).children(
                fileDrop
                  .root(
                    fileDrop.trigger(
                      focus.target(
                        control(
                          withStyleX(elementOf(h, "button"), styles.trigger),
                        ),
                      ),
                    ),
                  )
                  .attr(
                    "aria-label",
                    hasFiles ? `${props.label}, ${fileNames}` : undefined,
                  )
                  .attr("aria-busy", isLoading ? "true" : undefined)
                  .attr("aria-describedby", describedBy)
                  .children(...content),
                clear,
                FileNotice(h, {
                  props: {
                    names,
                    loading: isLoading,
                    invalid:
                      props.props.invalid === true || props.error !== undefined,
                  },
                }),
                props.props.name &&
                  h.input
                    .attrs({
                      type: "hidden",
                      form: props.props.form,
                    })
                    .disabled(isDisabled)
                    .onMount(SubmitFiles({ name: props.props.name, files })),
              );
            },
          }),
      }),
  });
};
