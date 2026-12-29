import { Button } from "astryx-effect/Button.ts";
import { CommandPalette, SearchAnswer } from "astryx-effect/CommandPalette.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Text } from "astryx-effect/Text.ts";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Command from "effect/ui/Command";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const BRANCHES = [
  { value: "main", label: "main", group: "Protected" },
  { value: "release-4", label: "release/4.x", group: "Protected" },
  { value: "checkout-retry", label: "fix/checkout-retry", group: "Open" },
  { value: "checkout-tax", label: "feat/checkout-tax", group: "Open" },
  { value: "search-index", label: "feat/search-index", group: "Open" },
];

const CommandPaletteServerSearchMessage = UiSchema.TaggedEnum({
  OpenedPalette: {},
  ClosedPalette: {},
  AskedForBranches: { id: Schema.Number, query: Schema.String },
  FoundBranches: { answer: SearchAnswer },
  PickedBranch: { value: Schema.String },
});

/** Stands in for a server; it wants some text before it searches. */
const FindBranches = Command.make(
  "CommandPaletteServerSearch.FindBranches",
  { args: { id: Schema.Number, query: Schema.String } },
  ({ id, query }) => {
    const text = query.trim().toLowerCase();
    return Effect.as(
      Effect.sleep(text === "" ? 0 : "600 millis"),
      CommandPaletteServerSearchMessage.FoundBranches({
        answer: {
          id,
          items:
            text === ""
              ? []
              : BRANCHES.filter(({ label }) => label.includes(text)),
        },
      }),
    );
  },
);

export const CommandPaletteServerSearch = Html.component({
  name: "CommandPaletteServerSearch",
  model: Schema.Struct({
    open: Schema.Boolean,
    branch: Schema.String,
    answer: Schema.optional(SearchAnswer),
  }),
  message: CommandPaletteServerSearchMessage,
}).make({
  init: () => ({ open: false, branch: "main" }),
  update: {
    OpenedPalette: ($) => $.evolve({ open: true }),
    ClosedPalette: ($) => $.evolve({ open: false }),
    AskedForBranches: ($, { id, query }) =>
      $.run(FindBranches.make({ id, query })),
    FoundBranches: ($, { answer }) => $.evolve({ answer: () => answer }),
    PickedBranch: ($, { value }) => $.evolve({ open: false, branch: value }),
  },
  view: (h, { open, branch, answer }) =>
    HStack(h, { gap: 3, vAlign: "center", wrap: "wrap" }).children(
      Button(h, {
        label: "Switch branch",
        onPress: CommandPaletteServerSearchMessage.OpenedPalette(),
      }),
      Text(h, { type: "supporting" }).children(
        `On ${BRANCHES.find(({ value }) => value === branch)?.label ?? branch}`,
      ),
      CommandPalette(h, {
        props: { open },
        label: "Switch branch",
        placeholder: "Search branches…",
        emptyBootstrapText: "Type part of a branch's name, such as checkout",
        emptySearchText: "No branch has that in its name",
        value: branch,
        search: { answer },
        onEmit: {
          RequestedClose: () =>
            CommandPaletteServerSearchMessage.ClosedPalette(),
          Picked: ({ value }) =>
            CommandPaletteServerSearchMessage.PickedBranch({ value }),
          Queried: ({ id, query }) =>
            CommandPaletteServerSearchMessage.AskedForBranches({ id, query }),
        },
      }),
    ),
});
