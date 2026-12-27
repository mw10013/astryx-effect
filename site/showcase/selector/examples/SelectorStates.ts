import { Selector } from "astryx-effect/Selector.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

const PLANS = [
  { value: "free", label: "Free" },
  { value: "team", label: "Team" },
];

export const SelectorStates = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 4, width: 280 }).children(
    Selector(h, {
      key: "read-only",
      label: "Current plan",
      props: { items: PLANS, value: "team", readOnly: true },
    }),
    Selector(h, {
      key: "disabled",
      label: "Next plan",
      description: "Only an owner can change it",
      props: { items: PLANS, value: "free", disabled: true },
    }),
  );
