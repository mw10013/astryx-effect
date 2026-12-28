import { Autocomplete } from "astryx-effect/Autocomplete.ts";
import { VStack } from "astryx-effect/VStack.ts";
import type * as Html from "effect/ui/html/Html";

const TEAMS = [
  { value: "design", label: "Design" },
  { value: "finance", label: "Finance" },
];

export const AutocompleteStates = <M>(h: Html.H<M>) =>
  VStack(h, { gap: 4, width: 280 }).children(
    Autocomplete(h, {
      key: "small",
      label: "Small",
      size: "sm",
      props: { items: TEAMS, value: "Design" },
    }),
    Autocomplete(h, {
      key: "warning",
      label: "New team",
      status: { type: "warning", message: "This creates a new team" },
      props: { items: TEAMS, value: "Desing" },
    }),
    Autocomplete(h, {
      key: "error",
      label: "Large, required",
      size: "lg",
      isRequired: true,
      props: { items: TEAMS, value: "", invalid: true },
      error: "Enter a team",
    }),
    Autocomplete(h, {
      key: "disabled",
      label: "Disabled",
      description: "Only an admin can change it",
      props: { items: TEAMS, value: "Finance", disabled: true },
    }),
  );
