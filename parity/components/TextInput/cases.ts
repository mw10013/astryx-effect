import { Search as SearchSvg } from "lucide-static";

import { svg } from "#astryx-effect/glyph.ts";
import type {
  TextInputProps as PortTextInputProps,
  TextInputSize,
  TextInputStatusType,
} from "#astryx-effect/TextInput.ts";
import type { Case, Node } from "#parity/cases.ts";
import {
  LONG,
  ringRoom,
  STATES,
  TEXT_INPUT_STATUS_VARIANTS,
  TEXT_INPUT_STATUSES,
  W,
} from "#parity/shared/cases.ts";

const Search = svg(SearchSvg);

// Without `onUpdate`, which each host wires on its own, the caller's
// elements and the StyleX styles.
type TextInputProps = Omit<
  PortTextInputProps<never>,
  "onUpdate" | "element" | "clearElement" | "containerXstyle" | "controlXstyle"
>;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly TextInput: {
      readonly props: TextInputProps;
      readonly children: readonly [];
    };
  }
}

type TextInputCase = Partial<Omit<TextInputProps, "props">> & {
  readonly props?: Partial<TextInputProps["props"]> | undefined;
};
const textInput = ({ props, ...look }: TextInputCase = {}): Node => ({
  component: "TextInput",
  props: { label: "Name", ...look, props: { value: "Ada Lovelace", ...props } },
  children: [],
});
const textInputStatus = (
  type: TextInputStatusType,
  message?: string,
): TextInputCase =>
  type === "error"
    ? { props: { invalid: true }, error: message }
    : { status: { type, message } };
const TEXT_INPUT_SIZES = [
  "sm",
  "md",
  "lg",
] as const satisfies readonly TextInputSize[];

export const cases: readonly Case[] = [
  {
    id: "text-input-help-or-busy",
    width: W,
    node: textInput({ isLoading: true, labelTooltip: "Billing address" }),
  },
  ...TEXT_INPUT_SIZES.map((size) => ({
    id: `text-input-size-${size}`,
    width: W,
    node: textInput({ size }),
  })),
  ...TEXT_INPUT_STATUS_VARIANTS.flatMap((statusVariant) =>
    TEXT_INPUT_STATUSES.flatMap((type) => [
      {
        id: `text-input-status-${statusVariant}-${type}`,
        width: W,
        node: textInput({ ...textInputStatus(type), statusVariant }),
      },
      {
        id: `text-input-status-${statusVariant}-${type}-message`,
        width: W,
        node: textInput({
          ...textInputStatus(type, `The ${type} message`),
          statusVariant,
          description: "As it appears on your profile",
        }),
      },
    ]),
  ),
  ...TEXT_INPUT_SIZES.map((size) => ({
    // The message box tucks under half the input's height.
    id: `text-input-status-message-size-${size}`,
    width: W,
    node: textInput({ size, ...textInputStatus("error", "Taken") }),
  })),
  {
    // A long unbroken message wraps inside the field.
    id: "text-input-status-message-long",
    width: 120,
    node: textInput({
      status: { type: "warning", message: LONG },
      statusVariant: "detached",
    }),
  },
  ...TEXT_INPUT_SIZES.map((size) => ({
    id: `text-input-start-icon-${size}`,
    width: W,
    node: textInput({
      size,
      startIcon: Search,
      placeholder: "Search...",
      props: { value: "" },
    }),
  })),
  {
    id: "text-input-description",
    width: W,
    node: textInput({ description: "As it appears on your profile" }),
  },
  {
    id: "text-input-placeholder",
    width: W,
    node: textInput({ props: { value: "" }, placeholder: "Full name" }),
  },
  ...TEXT_INPUT_SIZES.map((size) => ({
    id: `text-input-clear-size-${size}`,
    width: W,
    node: textInput({ size, hasClear: true }),
  })),
  {
    id: "text-input-clear-status",
    width: W,
    node: textInput({ ...textInputStatus("error", "Taken"), hasClear: true }),
  },
  {
    id: "text-input-clear-empty",
    width: W,
    node: textInput({ hasClear: true, props: { value: "" } }),
  },
  {
    id: "text-input-disabled",
    width: W,
    node: textInput({ props: { disabled: true }, description: "Locked" }),
  },
  {
    id: "text-input-disabled-placeholder",
    width: W,
    node: textInput({
      props: { disabled: true, value: "" },
      placeholder: "Full name",
    }),
  },
  ...(["password", "email", "search", "tel", "url"] as const).map((type) => ({
    id: `text-input-type-${type}`,
    width: W,
    node: textInput({ type }),
  })),
  {
    id: "text-input-read-only",
    width: W,
    node: textInput({ isReadOnly: true }),
  },
  {
    id: "text-input-required",
    width: W,
    node: textInput({ isRequired: true }),
  },
  {
    id: "text-input-optional",
    width: W,
    node: textInput({ isOptional: true }),
  },
  {
    // The label and description take no space, so the input sits at the top.
    id: "text-input-label-hidden",
    width: W,
    node: textInput({ isLabelHidden: true, description: "Hidden too" }),
  },
  {
    id: "text-input-width",
    width: W,
    node: textInput({ width: 200 }),
  },
  {
    // `minWidth: 0` on the field and the input lets the row shrink them.
    id: "text-input-narrow",
    width: 120,
    node: textInput({ props: { value: LONG } }),
  },
  ...STATES.flatMap((pseudo) => [
    {
      id: `text-input-${pseudo}`,
      width: W,
      node: ringRoom(textInput()),
      state: { pseudo, target: "Name" },
    },
    {
      id: `text-input-status-error-${pseudo}`,
      width: W,
      node: ringRoom(textInput(textInputStatus("error", "Taken"))),
      state: { pseudo, target: "Name" },
    },
  ]),
];
