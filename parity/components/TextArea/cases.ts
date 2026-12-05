import type {
  TextAreaProps as PortTextAreaProps,
  TextAreaSize,
} from "#astryx-effect/TextArea.ts";
import type { TextInputStatusType } from "#astryx-effect/TextInput.ts";
import type { Case, Node } from "#parity/cases.ts";
import {
  LONG,
  ringRoom,
  STATES,
  TEXT_INPUT_STATUS_VARIANTS,
  TEXT_INPUT_STATUSES,
  W,
} from "#parity/shared/cases.ts";

// Without `onUpdate`, which each host wires on its own, the caller's
// element and the StyleX styles.
type TextAreaProps = Omit<
  PortTextAreaProps<never>,
  "onUpdate" | "element" | "containerXstyle" | "controlXstyle"
>;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly TextArea: {
      readonly props: TextAreaProps;
      readonly children: readonly [];
    };
  }
}

type TextAreaCase = Partial<Omit<TextAreaProps, "props">> & {
  readonly props?: Partial<TextAreaProps["props"]> | undefined;
};
const PROSE = "A tall, thin portrait.\nSoft window light from the left.";
const textArea = ({ props, ...look }: TextAreaCase = {}): Node => ({
  component: "TextArea",
  props: { label: "Prompt", ...look, props: { value: PROSE, ...props } },
  children: [],
});
const textAreaStatus = (
  type: TextInputStatusType,
  message?: string,
): TextAreaCase =>
  type === "error"
    ? { props: { invalid: true }, error: message }
    : { status: { type, message } };
const TEXT_AREA_SIZES = [
  "sm",
  "md",
  "lg",
] as const satisfies readonly TextAreaSize[];

export const cases: readonly Case[] = [
  ...TEXT_AREA_SIZES.map((size) => ({
    id: `text-area-size-${size}`,
    width: W,
    node: textArea({ size }),
  })),
  ...TEXT_INPUT_STATUS_VARIANTS.flatMap((statusVariant) =>
    TEXT_INPUT_STATUSES.flatMap((type) => [
      {
        id: `text-area-status-${statusVariant}-${type}`,
        width: W,
        node: textArea({ ...textAreaStatus(type), statusVariant }),
      },
      {
        id: `text-area-status-${statusVariant}-${type}-message`,
        width: W,
        node: textArea({
          ...textAreaStatus(type, `The ${type} message`),
          statusVariant,
          description: "Describe the picture",
        }),
      },
    ]),
  ),
  {
    id: "text-area-description",
    width: W,
    node: textArea({ description: "Describe the picture" }),
  },
  {
    id: "text-area-placeholder",
    width: W,
    node: textArea({ props: { value: "" }, placeholder: "A prompt" }),
  },
  {
    id: "text-area-disabled",
    width: W,
    node: textArea({ props: { disabled: true }, description: "Locked" }),
  },
  {
    id: "text-area-read-only",
    width: W,
    node: textArea({ isReadOnly: true }),
  },
  {
    id: "text-area-required",
    width: W,
    node: textArea({ isRequired: true }),
  },
  {
    id: "text-area-optional",
    width: W,
    node: textArea({ isOptional: true }),
  },
  {
    id: "text-area-label-hidden",
    width: W,
    node: textArea({ isLabelHidden: true }),
  },
  {
    id: "text-area-rows",
    width: W,
    node: textArea({ rows: 6 }),
  },
  {
    id: "text-area-width",
    width: W,
    node: textArea({ width: 200 }),
  },
  {
    id: "text-area-long",
    width: 120,
    node: textArea({ props: { value: LONG } }),
  },
  ...STATES.flatMap((pseudo) => [
    {
      id: `text-area-${pseudo}`,
      width: W,
      node: ringRoom(textArea()),
      state: { pseudo, target: "Prompt" },
    },
    {
      id: `text-area-status-error-${pseudo}`,
      width: W,
      node: ringRoom(textArea(textAreaStatus("error", "Too long"))),
      state: { pseudo, target: "Prompt" },
    },
  ]),
];
