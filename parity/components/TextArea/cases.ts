import type {
  TextAreaProps as PortTextAreaProps,
  TextAreaSize,
} from "#astryx-effect/TextArea.ts";
import type { Case, Node } from "#parity/cases.ts";
import { LONG, ringRoom, STATES, W } from "#parity/shared/cases.ts";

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
const TEXT_AREA_SIZES = [
  "sm",
  "md",
  "lg",
] as const satisfies readonly TextAreaSize[];

export const cases: readonly Case[] = [
  {
    id: "text-area-help-or-busy",
    width: W,
    node: textArea({ isLoading: true }),
  },
  {
    id: "text-area-start-icon",
    width: W,
    node: textArea({ startIcon: "info" }),
  },
  {
    id: "text-area-counter",
    width: W,
    node: textArea({ maxLength: 2000, size: "lg" }),
  },
  {
    id: "text-area-counter-over",
    width: W,
    node: textArea({
      maxLength: 5,
      startIcon: "info",
      status: { type: "warning", message: "Check the length" },
    }),
  },
  ...TEXT_AREA_SIZES.map((size) => ({
    id: `text-area-size-${size}`,
    width: W,
    node: textArea({ size }),
  })),
  {
    id: "text-area-status-attached-error",
    width: W,
    node: textArea({ props: { invalid: true }, error: "The error message" }),
  },
  {
    id: "text-area-status-detached-warning",
    width: W,
    node: textArea({
      status: { type: "warning", message: "The warning message" },
      statusVariant: "detached",
    }),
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
      node: ringRoom(textArea({ props: { invalid: true }, error: "Too long" })),
      state: { pseudo, target: "Prompt" },
    },
  ]),
];
