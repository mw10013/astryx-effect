import {
  ComplexSelector,
  type ComplexSelectorOptions,
} from "astryx-effect/ComplexSelector.ts";
import { Grid } from "astryx-effect/Grid.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const State = Schema.Literals(["Invalid", "Loading", "Read-only", "Disabled"]);
type State = typeof State.Type;

const ComplexSelectorStatesMessage = UiSchema.TaggedEnum({
  RequestedOpen: { state: State },
  RequestedClose: { state: State },
});

const LOOKS: Readonly<
  Record<
    State,
    Partial<ComplexSelectorOptions<never>> & {
      readonly state?: Omit<ComplexSelectorOptions<never>["props"], "open">;
    }
  >
> = {
  Invalid: {
    isRequired: true,
    error: "Pick a budget",
    state: { invalid: true },
  },
  Loading: { triggerLabel: "$200 – $800", isLoading: true },
  "Read-only": {
    triggerLabel: "$200 – $800",
    labelTooltip: "Finance sets this budget.",
    state: { readOnly: true },
  },
  Disabled: {
    triggerLabel: "$200 – $800",
    disabledMessage: "You need the Editor role to change this.",
    state: { disabled: true },
  },
};

export const ComplexSelectorStates = Html.component({
  name: "ComplexSelectorStates",
  model: Schema.Struct({ open: Schema.NullOr(State) }),
  message: ComplexSelectorStatesMessage,
}).make({
  init: () => ({ open: null }),
  update: {
    RequestedOpen: ($, { state }) => $.evolve({ open: state }),
    RequestedClose: ($, { state }) =>
      $.evolve({ open: (open) => (open === state ? null : open) }),
  },
  view: (h, model) =>
    Grid(h, { columns: { minWidth: 220 }, gap: 4 }).children(
      State.literals.map((name) => {
        const { state, ...look } = LOOKS[name];
        return ComplexSelector(h, {
          ...look,
          key: name,
          label: `${name} budget`,
          content: "From $200 to $800 a month.",
          props: { ...state, open: model.open === name },
          onEmit: {
            RequestedOpen: () =>
              ComplexSelectorStatesMessage.RequestedOpen({ state: name }),
            RequestedClose: () =>
              ComplexSelectorStatesMessage.RequestedClose({ state: name }),
            Settled: () => undefined,
          },
        });
      }),
    ),
});
