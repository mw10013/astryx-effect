import * as Schema from "effect/Schema";

import type { FileInputMode, FileInputSize } from "#astryx-effect/FileInput.ts";
import type { Case, CaseState, Node } from "#parity/cases.ts";
import { ringRoom, W } from "#parity/shared/cases.ts";

/**
 * A file input as Astryx takes it: the chosen files by name, `isMultiple`
 * and `isDisabled`, and a status of any type. The port's side passes an
 * error status as the kit field's `invalid` and `error`.
 */
export const FileInputCaseProps = Schema.Struct({
  label: Schema.String,
  mode: Schema.optional(Schema.Literals(["input", "dropzone"])),
  size: Schema.optional(Schema.Literals(["sm", "md", "lg"])),
  placeholder: Schema.optional(Schema.String),
  description: Schema.optional(Schema.String),
  isLoading: Schema.optional(Schema.Boolean),
  isLabelHidden: Schema.optional(Schema.Boolean),
  isOptional: Schema.optional(Schema.Boolean),
  isRequired: Schema.optional(Schema.Boolean),
  isMultiple: Schema.optional(Schema.Boolean),
  isDisabled: Schema.optional(Schema.Boolean),
  status: Schema.optional(
    Schema.Struct({
      type: Schema.Literals(["error", "warning", "success"]),
      message: Schema.optional(Schema.String),
    }),
  ),
  statusVariant: Schema.optional(Schema.Literals(["attached", "detached"])),
  width: Schema.optional(Schema.Number),
  fileNames: Schema.optional(Schema.Array(Schema.String)),
});
type FileInputCaseProps = typeof FileInputCaseProps.Type;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly FileInput: {
      readonly props: FileInputCaseProps;
      readonly children: readonly [];
    };
  }
}

const fileInput = (props: Omit<FileInputCaseProps, "label">): Node => ({
  component: "FileInput",
  props: { label: "Resume", ...props },
  children: [],
});

const ONE = ["resume.pdf"];
const TWO = ["resume.pdf", "cover-letter.pdf"];
const LONG = ["a-very-long-file-name-for-the-quarterly-planning-review.pdf"];

const MODES = ["input", "dropzone"] as const satisfies readonly FileInputMode[];

const SIZES = ["sm", "md", "lg"] as const satisfies readonly FileInputSize[];

const STATUSES = [
  { type: "warning", message: "The file is large" },
  { type: "success", message: "Uploaded" },
  { type: "error", message: '"notes.txt" is not an accepted file type' },
] as const;

const FOCUS = {
  pseudo: "focus-visible",
  target: "Resume",
} as const satisfies CaseState;

export const cases: readonly Case[] = [
  ...MODES.flatMap((mode): Case[] => [
    { id: `file-input-${mode}`, width: W, node: fileInput({ mode }) },
    {
      id: `file-input-${mode}-multiple`,
      width: W,
      node: fileInput({ mode, isMultiple: true }),
    },
    {
      id: `file-input-${mode}-placeholder`,
      width: W,
      node: fileInput({ mode, placeholder: "Attach a PDF" }),
    },
    {
      id: `file-input-${mode}-file`,
      width: W,
      node: fileInput({ mode, fileNames: ONE }),
    },
    {
      id: `file-input-${mode}-files`,
      width: W,
      node: fileInput({ mode, isMultiple: true, fileNames: TWO }),
    },
    {
      id: `file-input-${mode}-long-name`,
      width: W,
      node: fileInput({ mode, fileNames: LONG }),
    },
    {
      id: `file-input-${mode}-disabled`,
      width: W,
      node: fileInput({ mode, isDisabled: true }),
    },
    {
      id: `file-input-${mode}-disabled-file`,
      width: W,
      node: fileInput({ mode, isDisabled: true, fileNames: ONE }),
    },
    {
      id: `file-input-${mode}-loading`,
      width: W,
      node: fileInput({ mode, isLoading: true, fileNames: ONE }),
    },
    ...STATUSES.flatMap((status): Case[] => [
      {
        id: `file-input-${mode}-${status.type}`,
        width: W,
        node: fileInput({ mode, status }),
      },
      {
        id: `file-input-${mode}-${status.type}-detached`,
        width: W,
        node: fileInput({ mode, status, statusVariant: "detached" }),
      },
    ]),
    {
      id: `file-input-${mode}-hover`,
      width: W,
      node: fileInput({ mode }),
      state: { pointer: { x: 160, y: mode === "dropzone" ? 60 : 36 } },
    },
    {
      id: `file-input-${mode}-focus-visible`,
      width: W,
      node: ringRoom(fileInput({ mode })),
      state: FOCUS,
    },
    {
      id: `file-input-${mode}-error-focus-visible`,
      width: W,
      node: ringRoom(fileInput({ mode, status: STATUSES[2] })),
      state: FOCUS,
    },
  ]),
  ...SIZES.map((size) => ({
    id: `file-input-size-${size}`,
    width: W,
    node: fileInput({ size, fileNames: ONE, status: STATUSES[0] }),
  })),
  {
    id: "file-input-label-hidden",
    width: W,
    node: fileInput({ isLabelHidden: true }),
  },
  {
    id: "file-input-description",
    width: W,
    node: fileInput({ description: "PDF, at most 5 MB" }),
  },
  {
    id: "file-input-optional",
    width: W,
    node: fileInput({ isOptional: true }),
  },
  {
    id: "file-input-required",
    width: W,
    node: fileInput({ isRequired: true }),
  },
  { id: "file-input-width", width: W, node: fileInput({ width: 200 }) },
];
