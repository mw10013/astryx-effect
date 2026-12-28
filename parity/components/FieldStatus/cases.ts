import type { FieldStatusProps } from "#astryx-effect/FieldStatus.ts";
import type { Case, Node } from "#parity/cases.ts";
import {
  LONG,
  TEXT_INPUT_STATUS_VARIANTS,
  TEXT_INPUT_STATUSES,
  W,
} from "#parity/shared/cases.ts";

type FieldStatusCaseProps = Omit<FieldStatusProps, "xstyle">;

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly FieldStatus: {
      readonly props: FieldStatusCaseProps;
      readonly children: readonly [];
    };
  }
}

const fieldStatus = (props: FieldStatusCaseProps): Node => ({
  component: "FieldStatus",
  props,
  children: [],
});

export const cases: readonly Case[] = [
  ...TEXT_INPUT_STATUS_VARIANTS.flatMap((variant) =>
    TEXT_INPUT_STATUSES.map((type) => ({
      id: `field-status-${variant}-${type}`,
      width: W,
      node: fieldStatus({ type, variant, message: `The ${type} message` }),
    })),
  ),
  {
    id: "field-status-detached-wraps",
    width: W,
    node: fieldStatus({ type: "error", variant: "detached", message: LONG }),
  },
];
