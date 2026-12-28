import { Rocket as RocketSvg } from "lucide-static";

import { type Glyph, svg } from "#astryx-effect/glyph.ts";
import type {
  Step,
  StepIndicatorPreset,
  StepperLookProps,
} from "#astryx-effect/Stepper.ts";
import type { Case, Node } from "#parity/cases.ts";
import { ringRoom, STATES, vstack } from "#parity/shared/cases.ts";

const Rocket = svg(RocketSvg);

export type StepCase = Omit<
  Step<never>,
  "key" | "xstyle" | "children" | "indicator" | "endContent"
> & {
  readonly indicator?: StepIndicatorPreset | Glyph | undefined;
  readonly endContent?: string | undefined;
  readonly content?: string | undefined;
};
type StepperProps = Omit<StepperLookProps, "xstyle"> & {
  readonly steps: readonly StepCase[];
  readonly isPressable?: boolean | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly Stepper: {
      readonly props: StepperProps;
      readonly children: readonly [];
    };
  }
}

const stepper = (props: StepperProps): Node => ({
  component: "Stepper",
  props,
  children: [],
});

const WIDE = 560;
const NARROW = 300;
const LAYOUTS = (["horizontal", "vertical"] as const).flatMap((orientation) =>
  (["separated", "on-track"] as const).map(
    (indicatorPosition) =>
      ({
        name: `${orientation}-${indicatorPosition}`,
        look: { orientation, indicatorPosition },
        width: orientation === "horizontal" ? WIDE : NARROW,
      }) as const,
  ),
);

const PLAIN: readonly StepCase[] = [
  { label: "Account" },
  { label: "Profile" },
  { label: "Billing" },
  { label: "Review" },
];
/** One of each text part, a cut label among them. */
const TEXTS: readonly StepCase[] = [
  { label: "Account", description: "Email and password" },
  { label: "Profile", isOptional: true, endContent: "2 min" },
  { label: "A label that runs past its step", description: "Card or invoice" },
];
const CONTENTS: readonly StepCase[] = PLAIN.map(({ label }) => ({
  label,
  description: `About ${label}`,
  content: "Its form goes here",
}));
/** Every status on a passed, the current and a later step. */
const STATUSES: readonly StepCase[] = [
  { label: "Accent", status: "accent" },
  { label: "Success", status: "success" },
  { label: "Warning", status: "warning" },
  { label: "Error", status: "error" },
  { label: "Current", status: "error" },
  { label: "Later", status: "warning" },
  { label: "Later still", status: "accent" },
];
const DISABLED: readonly StepCase[] = [
  { label: "Done", isDisabled: true },
  { label: "Failed", status: "error", isDisabled: true },
  { label: "Current" },
  { label: "Later", isDisabled: true },
  { label: "Launch", indicator: Rocket, isDisabled: true },
];
const withIndicator = (
  steps: readonly StepCase[],
  indicator: StepCase["indicator"],
) => steps.map((step) => ({ ...step, indicator }));

export const cases: readonly Case[] = [
  ...LAYOUTS.flatMap(({ name, look, width }): readonly Case[] => [
    {
      id: `stepper-${name}`,
      width,
      node: stepper({ ...look, activeStep: 2, steps: PLAIN }),
    },
    {
      id: `stepper-${name}-texts`,
      width,
      node: stepper({ ...look, activeStep: 1, steps: TEXTS }),
    },
    {
      id: `stepper-${name}-content`,
      width,
      node: stepper({ ...look, activeStep: 1, steps: CONTENTS }),
    },
    {
      id: `stepper-${name}-no-indicator`,
      width,
      node: stepper({
        ...look,
        activeStep: 1,
        steps: withIndicator(CONTENTS, "none"),
      }),
    },
    {
      id: `stepper-${name}-density`,
      width,
      node: vstack(
        { gap: 4 },
        ...(["compact", "balanced", "spacious"] as const).map((density) =>
          stepper({
            ...look,
            density,
            activeStep: 1,
            steps: CONTENTS.slice(0, 3),
          }),
        ),
      ),
    },
    {
      id: `stepper-${name}-pressable`,
      width,
      node: stepper({
        ...look,
        activeStep: 1,
        steps: [...CONTENTS.slice(0, 3), { label: "Locked", isDisabled: true }],
        isPressable: true,
      }),
    },
    ...STATES.map((pseudo): Case => ({
      id: `stepper-${name}-${pseudo}`,
      width: width + 16,
      node: ringRoom(
        stepper({
          ...look,
          activeStep: 1,
          steps: PLAIN.slice(0, 3),
          isPressable: true,
        }),
      ),
      state: { pseudo, target: "Go to step 2: Profile" },
    })),
  ]),
  {
    id: "stepper-statuses",
    width: NARROW,
    node: stepper({
      orientation: "vertical",
      activeStep: 4,
      steps: STATUSES,
    }),
  },
  {
    id: "stepper-statuses-number",
    width: NARROW,
    node: stepper({
      orientation: "vertical",
      activeStep: 4,
      steps: withIndicator(STATUSES, "number"),
    }),
  },
  {
    id: "stepper-statuses-custom",
    width: NARROW,
    node: stepper({
      orientation: "vertical",
      indicatorPosition: "on-track",
      activeStep: 4,
      steps: withIndicator(STATUSES, Rocket),
    }),
  },
  {
    id: "stepper-disabled",
    width: NARROW,
    node: stepper({
      orientation: "vertical",
      activeStep: 2,
      steps: DISABLED,
    }),
  },
  {
    id: "stepper-step-density",
    width: NARROW,
    node: stepper({
      orientation: "vertical",
      activeStep: 1,
      density: "compact",
      steps: PLAIN.map((step, index) => ({
        ...step,
        density: index === 1 ? "spacious" : undefined,
      })),
    }),
  },
  ...(["separated", "on-track"] as const).flatMap(
    (indicatorPosition): readonly Case[] => [
      ...(["withLabelAndControls", "withLabel", "hiddenLabel"] as const).map(
        (collapsedVariant): Case => ({
          id: `stepper-compact-${indicatorPosition}-${collapsedVariant}`,
          width: NARROW,
          node: stepper({
            indicatorPosition,
            activeStep: 1,
            steps: CONTENTS,
            horizontalOptions: { minimumStepWidth: 112, collapsedVariant },
            isPressable: true,
          }),
        }),
      ),
      {
        id: `stepper-compact-${indicatorPosition}-last`,
        width: NARROW,
        node: stepper({
          indicatorPosition,
          activeStep: 3,
          steps: [
            ...PLAIN.slice(0, 3),
            { label: "Review", status: "warning", isOptional: true },
          ],
          isPressable: true,
        }),
      },
    ],
  ),
];
