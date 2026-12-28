import { Button } from "astryx-effect/Button.ts";
import { Selector } from "astryx-effect/Selector.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as Select from "effect/ui/kit/Select";
import * as UiSchema from "effect/ui/UiSchema";

const PEOPLE = ["Ada Lovelace", "Grace Hopper", "Katherine Johnson"];

const SelectorDefaultOpenMessage = UiSchema.TaggedEnum({
  PressedAssign: {},
  PickedPerson: { value: Select.SelectValue },
});

export const SelectorDefaultOpen = Html.component({
  name: "SelectorDefaultOpen",
  model: Schema.Struct({
    isAssigning: Schema.Boolean,
    person: Select.SelectValue,
  }),
  message: SelectorDefaultOpenMessage,
}).make({
  init: () => ({ isAssigning: false, person: null }),
  update: {
    PressedAssign: ($) => $.evolve({ isAssigning: true }),
    PickedPerson: ($, { value }) => $.evolve({ person: () => value }),
  },
  view: (h, model) =>
    model.isAssigning
      ? Selector(h, {
          label: "Assignee",
          isDefaultOpen: true,
          width: 280,
          props: { items: PEOPLE, value: model.person },
          onEmit: {
            Picked: ({ value }) =>
              SelectorDefaultOpenMessage.PickedPerson({ value }),
          },
        })
      : Button(h, {
          label: "Assign someone",
          onPress: SelectorDefaultOpenMessage.PressedAssign(),
        }),
});
