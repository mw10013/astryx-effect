import type {
  ProgressBarLookProps,
  ProgressBarVariant,
} from "#astryx-effect/ProgressBar.ts";
import type { Case, Node } from "#parity/cases.ts";
import { W } from "#parity/shared/cases.ts";

// Astryx's value props, which the port's renderer turns into the kit's.
type ProgressBarProps = Omit<ProgressBarLookProps, "xstyle"> & {
  readonly value?: number | undefined;
  readonly max?: number | undefined;
  readonly isIndeterminate?: boolean | undefined;
  /** Astryx's `formatValueLabel` result; the kit's `valueText`. */
  readonly valueText?: string | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly ProgressBar: {
      readonly props: ProgressBarProps;
      readonly children: readonly [];
    };
  }
}

const progressBar = (props: Partial<ProgressBarProps> = {}): Node => ({
  component: "ProgressBar",
  props: { label: "Uploading photos", value: 45, ...props },
  children: [],
});
const PROGRESS_BAR_VARIANTS = [
  "accent",
  "success",
  "warning",
  "error",
  "neutral",
] as const satisfies readonly ProgressBarVariant[];
const MARKS = [
  { value: 30, label: "Q1 target" },
  { value: 80, label: "Goal" },
];

// The indeterminate fill is drawn at rest: the screenshot cancels its slide.
export const cases: readonly Case[] = [
  ...PROGRESS_BAR_VARIANTS.map((variant) => ({
    id: `progress-bar-variant-${variant}`,
    width: W,
    node: progressBar({ variant, hasValueLabel: true }),
  })),
  ...([0, 2, 100] as const).map((value) => ({
    id: `progress-bar-value-${String(value)}`,
    width: W,
    node: progressBar({ value }),
  })),
  {
    id: "progress-bar-value-label",
    width: W,
    node: progressBar({ hasValueLabel: true }),
  },
  {
    id: "progress-bar-value-text",
    width: W,
    node: progressBar({
      label: "Disk usage",
      value: 3.2,
      max: 5,
      hasValueLabel: true,
      valueText: "3.2 GB of 5 GB",
    }),
  },
  {
    id: "progress-bar-label-hidden",
    width: W,
    node: progressBar({ isLabelHidden: true }),
  },
  {
    id: "progress-bar-label-hidden-value-label",
    width: W,
    node: progressBar({ isLabelHidden: true, hasValueLabel: true }),
  },
  {
    id: "progress-bar-disabled",
    width: W,
    node: progressBar({ isDisabled: true, hasValueLabel: true }),
  },
  {
    id: "progress-bar-marks",
    width: W,
    node: progressBar({ marks: MARKS }),
  },
  {
    id: "progress-bar-marks-success",
    width: W,
    node: progressBar({ marks: MARKS, variant: "success" }),
  },
  {
    id: "progress-bar-marks-disabled",
    width: W,
    node: progressBar({ marks: MARKS, isDisabled: true }),
  },
  {
    id: "progress-bar-indeterminate",
    width: W,
    node: progressBar({ isIndeterminate: true, hasValueLabel: true }),
  },
  {
    id: "progress-bar-indeterminate-disabled",
    width: W,
    node: progressBar({ isIndeterminate: true, isDisabled: true }),
  },
];
